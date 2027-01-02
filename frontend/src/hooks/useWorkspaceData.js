import { useCallback, useEffect, useRef, useState } from "react";
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  replaceApplications,
} from "../api/applications.js";
import { getSettings, updateSettings } from "../api/settings.js";
import { isValidApplicationList } from "../data/dashboardData.js";
import { isValidSettings } from "../utils/settings.js";

function applicationsFrom(response) {
  if (
    response?.success !== true ||
    !isValidApplicationList(response.applications)
  )
    throw new Error("The server returned invalid application data.");
  return response.applications;
}

function settingsFrom(response) {
  if (!isValidSettings(response))
    throw new Error("The server returned invalid settings.");
  return response;
}

function applicationFrom(response) {
  if (
    response?.success !== true ||
    !isValidApplicationList([response.application])
  )
    throw new Error(
      "The server returned an invalid application. Refresh to check the saved data.",
    );
  return response.application;
}

export default function useWorkspaceData(enabled) {
  const [applications, setApplications] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mutation, setMutation] = useState("");
  const generation = useRef(0);
  const locked = useRef(false);
  const stale = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled || locked.current) return;
    const current = ++generation.current;
    setLoading(true);
    setError("");
    try {
      const [apps, preferences] = await Promise.all([
        getApplications(),
        getSettings(),
      ]);
      const nextApplications = applicationsFrom(apps);
      const nextSettings = settingsFrom(preferences);
      if (current !== generation.current) return;
      stale.current = false;
      setApplications(nextApplications);
      setSettings(nextSettings);
    } catch (failure) {
      if (current === generation.current)
        setError(failure.message || "Could not load workspace data.");
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) refresh();
    return () => {
      generation.current++;
    };
  }, [enabled, refresh]);

  async function mutate(kind, operation) {
    if (!enabled || locked.current)
      throw new Error("Another change is in progress. Please wait.");
    if (stale.current)
      throw new Error("Refresh the workspace before making another change.");
    locked.current = true;
    generation.current++;
    setLoading(false);
    setMutation(kind);
    try {
      return await operation();
    } catch (failure) {
      if (failure.replacementCompleted) throw failure;
      if (
        (failure.name === "ApiError" &&
          (failure.status === null || failure.status >= 500)) ||
        failure.message?.includes("Refresh")
      ) {
        stale.current = true;
        const message =
          "The change could not be confirmed. Close the dialog and refresh the workspace before retrying.";
        setError(message);
        throw new Error(message);
      }
      throw failure;
    } finally {
      locked.current = false;
      setMutation("");
    }
  }

  function create(data) {
    return mutate("create", async () => {
      const row = applicationFrom(await createApplication(data));
      setApplications((current) => [
        row,
        ...current.filter((item) => item.id !== row.id),
      ]);
      return row;
    });
  }

  function update(id, data) {
    return mutate("update", async () => {
      const row = applicationFrom(await updateApplication(id, data));
      if (row.id !== id)
        throw new Error(
          "The server returned an unexpected ID. Refresh to check the saved data.",
        );
      setApplications((current) =>
        current.map((item) => (item.id === id ? row : item)),
      );
      return row;
    });
  }

  function remove(id) {
    return mutate("delete", async () => {
      const response = await deleteApplication(id);
      if (response?.success !== true)
        throw new Error(
          "Deletion could not be confirmed. Refresh to check the saved data.",
        );
      setApplications((current) => current.filter((item) => item.id !== id));
    });
  }

  function saveSettings(patch) {
    return mutate("settings", async () => {
      const next = settingsFrom(await updateSettings(patch));
      setSettings(next);
      return next;
    });
  }

  function replace(records) {
    return mutate("replace", async () => {
      const result = await replaceApplications(records);
      if (result?.success !== true)
        throw new Error(
          "Replacement could not be confirmed. Refresh to check the saved data.",
        );
      try {
        setApplications(applicationsFrom(await getApplications()));
        setError("");
      } catch {
        const message =
          "Replacement succeeded, but the updated list could not be loaded. Refresh before making further changes.";
        stale.current = true;
        setError(message);
        const failure = new Error(message);
        failure.replacementCompleted = true;
        throw failure;
      }
      return result;
    });
  }

  return {
    applications,
    settings,
    loading,
    error,
    mutation,
    refresh,
    create,
    update,
    remove,
    saveSettings,
    replace,
  };
}
