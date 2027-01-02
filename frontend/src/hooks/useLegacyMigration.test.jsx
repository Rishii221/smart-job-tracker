import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import useLegacyMigration from "./useLegacyMigration.js";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { defaultSettings, SETTINGS_KEY } from "../utils/settings.js";
import {
  getApplications,
  importApplications,
  replaceApplications,
} from "../api/applications.js";
import { getSettings, updateSettings } from "../api/settings.js";

vi.mock("../api/applications.js", () => ({
  getApplications: vi.fn(),
  importApplications: vi.fn(),
  replaceApplications: vi.fn(),
}));
vi.mock("../api/settings.js", () => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
}));

const record = {
  id: "legacy-real",
  company: "Acme",
  title: "Engineer",
  type: "Full-time",
  applied: "2024-02-29",
  status: "Applied",
};
let remote;
let settings;
let original;
let writes;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  remote = [];
  settings = structuredClone(defaultSettings);
  getApplications.mockImplementation(async () => ({
    success: true,
    applications: structuredClone(remote),
  }));
  getSettings.mockImplementation(async () => structuredClone(settings));
  importApplications.mockImplementation(async (rows) => {
    remote.push(...structuredClone(rows));
    return { success: true, imported: rows.length };
  });
  updateSettings.mockImplementation(async (next) => {
    settings = structuredClone(next);
    return settings;
  });
});

afterEach(() => {
  if (original) {
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(
      original.applications,
    );
    expect(localStorage.getItem(SETTINGS_KEY)).toBe(original.settings);
    expect(
      writes.mock.contexts.filter(
        (context, index) =>
          context === localStorage &&
          [APPLICATIONS_STORAGE_KEY, SETTINGS_KEY].includes(
            writes.mock.calls[index][0],
          ),
      ),
    ).toHaveLength(0);
  }
  vi.restoreAllMocks();
  vi.clearAllMocks();
  original = null;
  localStorage.clear();
  sessionStorage.clear();
});

function seed(applications = [record], localSettings) {
  localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(applications));
  if (localSettings)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(localSettings));
  original = {
    applications: localStorage.getItem(APPLICATIONS_STORAGE_KEY),
    settings: localStorage.getItem(SETTINGS_KEY),
  };
  const setItem = Storage.prototype.setItem;
  writes = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(function (key, value) {
      return setItem.call(this, key, value);
    });
}

async function preview() {
  const hook = renderHook(() => useLegacyMigration());
  await waitFor(() => expect(hook.result.current.phase).toBe("preview"));
  return hook;
}

async function confirm(hook) {
  await act(async () => {
    await hook.result.current.confirm();
  });
}

it("does not request migration for missing, empty or demo-only applications", async () => {
  const hook = renderHook(() => useLegacyMigration());
  expect(hook.result.current.phase).toBe("idle");
  hook.unmount();
  seed(initialApplications);
  const demo = renderHook(() => useLegacyMigration());
  expect(demo.result.current.phase).toBe("idle");
  expect(getApplications).not.toHaveBeenCalled();
});

it("imports and verifies actual records before reporting success", async () => {
  seed();
  const hook = await preview();
  expect(hook.result.current.preview.ready).toHaveLength(1);
  await confirm(hook);
  expect(hook.result.current.phase).toBe("success");
  expect(getApplications).toHaveBeenCalledTimes(3);
  expect(importApplications).toHaveBeenCalledTimes(1);
  expect(replaceApplications).not.toHaveBeenCalled();
});

it("blocks conflicting IDs and invalid records", async () => {
  seed([record, { ...record, id: "invalid", applied: "bad" }]);
  remote = [{ ...record, title: "Different" }];
  const hook = await preview();
  expect(hook.result.current.preview.conflicts).toHaveLength(1);
  expect(hook.result.current.preview.invalid).toHaveLength(1);
  await confirm(hook);
  expect(importApplications).not.toHaveBeenCalled();
});

it("reconciles an interrupted request before retrying without duplicate imports", async () => {
  seed([record, { ...record, id: "second" }]);
  importApplications.mockImplementationOnce(async (rows) => {
    remote.push(structuredClone(rows[0]));
    throw new Error("Connection interrupted");
  });
  const hook = await preview();
  await confirm(hook);
  expect(hook.result.current.phase).toBe("error");
  await act(async () => {
    await hook.result.current.refresh();
  });
  expect(hook.result.current.preview.identical).toHaveLength(1);
  expect(hook.result.current.preview.ready.map((row) => row.id)).toEqual([
    "second",
  ]);
  await confirm(hook);
  expect(hook.result.current.phase).toBe("success");
  expect(remote.map((row) => row.id)).toEqual(["legacy-real", "second"]);
});

it("does not mark success if verification fails", async () => {
  seed();
  importApplications.mockResolvedValueOnce({ success: true });
  const hook = await preview();
  await confirm(hook);
  expect(hook.result.current.phase).toBe("error");
  expect(hook.result.current.error).toMatch(/verification/i);
});

it("requires an explicit settings choice and preserves server settings when chosen", async () => {
  seed([record], { ...defaultSettings, theme: "dark" });
  const hook = await preview();
  expect(hook.result.current.preview.settingsConflict).toBe(true);
  await confirm(hook);
  expect(importApplications).not.toHaveBeenCalled();
  expect(updateSettings).not.toHaveBeenCalled();
  act(() => hook.result.current.selectChoice("backend"));
  await confirm(hook);
  expect(hook.result.current.phase).toBe("success");
  expect(updateSettings).not.toHaveBeenCalled();
  expect(settings.theme).toBe("light");
});

it("updates settings only when the user chooses local settings", async () => {
  seed([record], { ...defaultSettings, theme: "dark" });
  const hook = await preview();
  act(() => hook.result.current.selectChoice("local"));
  await confirm(hook);
  expect(updateSettings).toHaveBeenCalledWith({
    ...defaultSettings,
    theme: "dark",
  });
  expect(hook.result.current.phase).toBe("success");
});

it("refreshes instead of importing if backend data changed after preview", async () => {
  seed();
  const hook = await preview();
  remote = [{ ...record, title: "Changed" }];
  await confirm(hook);
  expect(hook.result.current.phase).toBe("error");
  expect(importApplications).not.toHaveBeenCalled();
});
