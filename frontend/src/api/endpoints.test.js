import { afterEach, expect, it, vi } from "vitest";
import { API_BASE_URL } from "./client.js";
import {
  getApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  importApplications,
  replaceApplications,
} from "./applications.js";
import { getSettings, updateSettings } from "./settings.js";

const fetchMock = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function setup() {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => '{"success":true,"applications":[]}',
  });
}

it("serializes supported application filters and forwards cancellation", async () => {
  setup();
  const controller = new AbortController();
  const result = await getApplications(
    {
      search: "Acme & Co",
      status: "Interview",
      fromDate: "2027-01-01",
      toDate: "",
      sortBy: "applied",
      order: "desc",
    },
    { signal: controller.signal },
  );
  expect(result).toEqual({ success: true, applications: [] });
  expect(fetchMock.mock.calls[0][0]).toBe(
    API_BASE_URL +
      "/applications?search=Acme+%26+Co&status=Interview&fromDate=2027-01-01&sortBy=applied&order=desc",
  );
  expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
});

it("uses the CRUD, import and replacement endpoints with original IDs", async () => {
  setup();
  const record = { id: "legacy/1", company: "Acme" };
  await getApplication(record.id);
  await createApplication({ company: "Acme" });
  await updateApplication(record.id, { company: "Other" });
  await deleteApplication(record.id);
  await importApplications([record]);
  await replaceApplications([record]);
  expect(
    fetchMock.mock.calls.map(([url, options]) => [url, options.method]),
  ).toEqual([
    [API_BASE_URL + "/applications/legacy%2F1", "GET"],
    [API_BASE_URL + "/applications", "POST"],
    [API_BASE_URL + "/applications/legacy%2F1", "PATCH"],
    [API_BASE_URL + "/applications/legacy%2F1", "DELETE"],
    [API_BASE_URL + "/applications/import", "POST"],
    [API_BASE_URL + "/applications/replace", "PUT"],
  ]);
  expect(JSON.parse(fetchMock.mock.calls[4][1].body)).toEqual({
    applications: [record],
  });
  expect(JSON.parse(fetchMock.mock.calls[5][1].body)).toEqual({
    applications: [record],
  });
});

it("uses settings endpoints and preserves the response structure", async () => {
  setup();
  const settings = {
    profile: { name: "Jordan Lee", email: "" },
    theme: "light",
    defaultStatus: "Applied",
  };
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(settings),
  });
  await expect(getSettings()).resolves.toEqual(settings);
  await expect(updateSettings({ theme: "dark" })).resolves.toEqual(settings);
  expect(
    fetchMock.mock.calls.map(([url, options]) => [url, options.method]),
  ).toEqual([
    [API_BASE_URL + "/settings", "GET"],
    [API_BASE_URL + "/settings", "PATCH"],
  ]);
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    theme: "dark",
  });
});
