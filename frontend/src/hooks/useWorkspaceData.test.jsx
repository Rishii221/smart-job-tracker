import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import useWorkspaceData from "./useWorkspaceData.js";
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  replaceApplications,
} from "../api/applications.js";
import { getSettings, updateSettings } from "../api/settings.js";
import { defaultSettings } from "../utils/settings.js";

vi.mock("../api/applications.js", () => ({
  getApplications: vi.fn(),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
  replaceApplications: vi.fn(),
}));
vi.mock("../api/settings.js", () => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
}));

const row = {
  id: "legacy-one",
  company: "Acme",
  title: "Engineer",
  type: "Full-time",
  applied: "2024-02-29",
  status: "Applied",
  location: "",
  salary: "",
  interviewDate: "",
  description: "",
  url: "",
  notes: "",
  tone: "indigo",
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  getApplications.mockResolvedValue({ success: true, applications: [] });
  getSettings.mockResolvedValue(structuredClone(defaultSettings));
});

async function loaded() {
  const hook = renderHook(() => useWorkspaceData(true));
  await waitFor(() =>
    expect(hook.result.current.settings).toEqual(defaultSettings),
  );
  return hook;
}

async function run(callback) {
  await act(async () => {
    await callback();
  });
}

it("waits for migration approval and loads an empty collection without fallback", async () => {
  localStorage.setItem("smartjob.applications.v1", JSON.stringify([row]));
  const hook = renderHook(({ enabled }) => useWorkspaceData(enabled), {
    initialProps: { enabled: false },
  });
  expect(getApplications).not.toHaveBeenCalled();
  hook.rerender({ enabled: true });
  await waitFor(() =>
    expect(hook.result.current.settings).toEqual(defaultSettings),
  );
  expect(hook.result.current.applications).toEqual([]);
  expect(JSON.parse(localStorage.getItem("smartjob.applications.v1"))).toEqual([
    row,
  ]);
});

it("shows initial errors and retries loading without falling back", async () => {
  getApplications.mockRejectedValueOnce(new Error("Offline"));
  const hook = renderHook(() => useWorkspaceData(true));
  await waitFor(() => expect(hook.result.current.error).toBe("Offline"));
  expect(hook.result.current.settings).toBeNull();
  await run(() => hook.result.current.refresh());
  expect(hook.result.current.settings).toEqual(defaultSettings);
  expect(hook.result.current.error).toBe("");
});

it("updates shared state only after successful create, update and delete", async () => {
  const hook = await loaded();
  createApplication.mockResolvedValue({ success: true, application: row });
  updateApplication.mockResolvedValue({
    success: true,
    application: { ...row, title: "Lead" },
  });
  deleteApplication.mockResolvedValue({ success: true });
  await run(() => hook.result.current.create({ company: "Acme" }));
  expect(hook.result.current.applications).toEqual([row]);
  await run(() => hook.result.current.update(row.id, { title: "Lead" }));
  expect(hook.result.current.applications[0].title).toBe("Lead");
  await run(() => hook.result.current.remove(row.id));
  expect(hook.result.current.applications).toEqual([]);
  expect(localStorage.length).toBe(0);
});

it("preserves state on failed mutations and rejects overlapping submissions", async () => {
  const hook = await loaded();
  let finish;
  createApplication.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  let pending;
  act(() => {
    pending = hook.result.current.create(row);
  });
  expect(hook.result.current.mutation).toBe("create");
  await expect(hook.result.current.create(row)).rejects.toThrow(/in progress/);
  await run(async () => {
    finish({ success: true, application: row });
    await pending;
  });
  updateApplication.mockRejectedValue(new Error("Update failed"));
  deleteApplication.mockRejectedValue(new Error("Delete failed"));
  await run(async () => {
    await expect(
      hook.result.current.update(row.id, { title: "Lead" }),
    ).rejects.toThrow("Update failed");
    await expect(hook.result.current.remove(row.id)).rejects.toThrow(
      "Delete failed",
    );
  });
  expect(hook.result.current.applications).toEqual([row]);
  expect(createApplication).toHaveBeenCalledTimes(1);
});

it("loads and saves settings only after a successful response", async () => {
  const hook = await loaded();
  const dark = { ...defaultSettings, theme: "dark", defaultStatus: "Offer" };
  updateSettings
    .mockResolvedValueOnce(dark)
    .mockRejectedValueOnce(new Error("Failed"));
  await run(() => hook.result.current.saveSettings(dark));
  expect(hook.result.current.settings).toEqual(dark);
  await run(async () => {
    await expect(
      hook.result.current.saveSettings(defaultSettings),
    ).rejects.toThrow("Failed");
  });
  expect(hook.result.current.settings).toEqual(dark);
  expect(localStorage.length).toBe(0);
});

it("refreshes after replacement and keeps old state if the request fails", async () => {
  getApplications.mockResolvedValue({ success: true, applications: [row] });
  const hook = await loaded();
  replaceApplications
    .mockRejectedValueOnce(new Error("Failed"))
    .mockResolvedValueOnce({ success: true });
  await run(async () => {
    await expect(hook.result.current.replace([])).rejects.toThrow("Failed");
  });
  expect(hook.result.current.applications).toEqual([row]);
  getApplications.mockResolvedValueOnce({ success: true, applications: [] });
  await run(() => hook.result.current.replace([]));
  expect(hook.result.current.applications).toEqual([]);
});
