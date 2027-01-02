import { useCallback, useEffect, useRef, useState } from "react";
import { getApplications, importApplications } from "../api/applications.js";
import { getSettings, updateSettings } from "../api/settings.js";
import { API_BASE_URL } from "../api/client.js";
import {
  prepareLegacyData,
  readLegacyStorage,
  reconcileLegacy,
  sameSnapshot,
} from "../utils/legacyStorage.js";

const markerKey = "smartjob.legacy-migration.session.v1";
const receiptKey = "smartjob.legacy-migration.verified.v1";
const initial = { phase: "idle", preview: null, error: "", choice: "" };

async function fingerprint(snapshot, settings) {
  try {
    const bytes = new TextEncoder().encode(
      JSON.stringify([
        API_BASE_URL,
        snapshot.applications.raw,
        snapshot.settings.raw,
        settings,
      ]),
    );
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  } catch {
    return null;
  }
}

async function readBackend() {
  const [applications, settings] = await Promise.all([
    getApplications(),
    getSettings(),
  ]);
  if (applications?.success !== true)
    throw new Error("The API returned an invalid application response.");
  return { applications: applications.applications, settings };
}

export default function useLegacyMigration() {
  const [state, setState] = useState(initial);
  const [resolved, setResolved] = useState(false);
  const generation = useRef(0);
  const snapshotRef = useRef(null);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    setResolved(false);
    const current = ++generation.current;
    const snapshot = readLegacyStorage();
    snapshotRef.current = snapshot;
    const prepared = prepareLegacyData(snapshot);
    if (
      !prepared.records.length &&
      !prepared.invalid.length &&
      !prepared.settings &&
      !prepared.problems.length
    ) {
      setState(initial);
      setResolved(true);
      return;
    }
    setState({ ...initial, phase: "checking" });
    try {
      const remote = await readBackend();
      const preview = reconcileLegacy(
        prepared,
        remote.applications,
        remote.settings,
      );
      // A verified receipt identifies a historical backup. Subsequent server edits
      // and deletions must never cause that backup to be imported again.
      const receipt = await fingerprint(snapshot, null);
      let previouslyVerified = false;
      try {
        previouslyVerified =
          !!receipt && window.localStorage.getItem(receiptKey) === receipt;
      } catch {}
      if (current !== generation.current) return;
      if (previouslyVerified) {
        setState(initial);
        setResolved(true);
        return;
      }
      let acknowledged = false;
      const digest = await fingerprint(snapshot, remote.settings);
      try {
        acknowledged =
          !!digest && window.sessionStorage.getItem(markerKey) === digest;
      } catch {}
      if (current !== generation.current) return;
      if (
        !preview.ready.length &&
        !preview.conflicts.length &&
        !preview.invalid.length &&
        !preview.problems.length &&
        (!preview.settingsConflict || acknowledged)
      ) {
        if (receipt) {
          try {
            window.localStorage.setItem(receiptKey, receipt);
          } catch {}
        }
        setState(initial);
        setResolved(true);
      } else {
        setState({ ...initial, phase: "preview", preview });
      }
    } catch (error) {
      if (current === generation.current)
        setState({
          ...initial,
          phase: "error",
          error: error.message || "Could not load migration preview.",
        });
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      generation.current++;
    };
  }, [refresh]);

  function selectChoice(choice) {
    if (choice === "local" || choice === "backend")
      setState((previous) => ({ ...previous, choice }));
  }

  async function confirm() {
    const { preview, choice } = state;
    if (
      busy.current ||
      !preview ||
      preview.invalid.length ||
      preview.conflicts.length ||
      preview.problems.length ||
      (preview.settingsConflict && !choice)
    )
      return;
    busy.current = true;
    const current = ++generation.current;
    const snapshot = snapshotRef.current;
    setState((previous) => ({ ...previous, phase: "importing", error: "" }));
    try {
      if (!sameSnapshot(snapshot, readLegacyStorage()))
        throw new Error(
          "Browser data changed. Refresh the preview before importing.",
        );
      const before = await readBackend();
      const fresh = reconcileLegacy(
        prepareLegacyData(snapshot),
        before.applications,
        before.settings,
      );
      if (
        fresh.conflicts.length ||
        JSON.stringify(fresh.ready) !== JSON.stringify(preview.ready) ||
        JSON.stringify(fresh.backendSettings) !==
          JSON.stringify(preview.backendSettings)
      ) {
        throw new Error(
          "Backend data changed. Refresh the preview before importing.",
        );
      }
      if (fresh.ready.length) await importApplications(fresh.ready);
      const expectedSettings =
        fresh.settingsConflict && choice === "local"
          ? fresh.settings
          : before.settings;
      if (fresh.settingsConflict && choice === "local")
        await updateSettings(fresh.settings);
      if (current !== generation.current) return;
      setState((previous) => ({ ...previous, phase: "verifying" }));
      const after = await readBackend();
      const verified = reconcileLegacy(
        prepareLegacyData(snapshot),
        after.applications,
        after.settings,
      );
      if (
        verified.ready.length ||
        verified.conflicts.length ||
        JSON.stringify(after.settings) !== JSON.stringify(expectedSettings) ||
        !sameSnapshot(snapshot, readLegacyStorage())
      ) {
        throw new Error(
          "Verification failed. Refresh the preview to reconcile before retrying.",
        );
      }
      const digest = await fingerprint(snapshot, after.settings);
      const receipt = await fingerprint(snapshot, null);
      if (current !== generation.current) return;
      try {
        if (receipt) window.localStorage.setItem(receiptKey, receipt);
      } catch {}
      try {
        if (digest) window.sessionStorage.setItem(markerKey, digest);
      } catch {}
      setResolved(true);
      setState((previous) => ({
        ...previous,
        phase: "success",
        preview: verified,
      }));
    } catch (error) {
      if (current === generation.current) {
        setState((previous) => ({
          ...previous,
          phase: "error",
          error:
            error.message ||
            "Migration failed. Refresh the preview before retrying.",
        }));
      }
    } finally {
      busy.current = false;
    }
  }

  function dismiss() {
    if (!busy.current) {
      generation.current++;
      setState(initial);
    }
  }

  return { ...state, resolved, refresh, confirm, dismiss, selectChoice };
}
