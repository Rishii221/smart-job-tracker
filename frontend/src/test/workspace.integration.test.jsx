import { webcrypto } from "node:crypto";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../App.jsx";
import { defaultSettings } from "../utils/settings.js";
import { APPLICATIONS_STORAGE_KEY } from "../data/dashboardData.js";
import {
  getApplications,
  importApplications,
  createApplication,
} from "../api/applications.js";
import { getSettings } from "../api/settings.js";

vi.mock("../api/applications.js", async (original) => ({
  ...(await original()),
  getApplications: vi.fn(),
  importApplications: vi.fn(),
  createApplication: vi.fn(),
}));
vi.mock("../api/settings.js", async (original) => ({
  ...(await original()),
  getSettings: vi.fn(),
}));

const legacy = {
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
  tone: "",
};
let remote;
beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  remote = [];
  getApplications.mockImplementation(async () => ({
    success: true,
    applications: structuredClone(remote),
  }));
  getSettings.mockResolvedValue({ ...defaultSettings, theme: "dark" });
  importApplications.mockImplementation(async (rows) => {
    remote.push(...rows);
    return { success: true };
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

it("loads the theme and empty backend without sample fallback", async () => {
  render(<App />);
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  expect(
    screen.getByText("Total applications").closest("article"),
  ).toHaveTextContent("0");
  expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBeNull();
});

it("blocks normal workspace access until legacy migration is explicitly confirmed", async () => {
  const raw = JSON.stringify([legacy]);
  localStorage.setItem(APPLICATIONS_STORAGE_KEY, raw);
  render(<App />);
  const dialog = await screen.findByRole("dialog", {
    name: "Migrate browser data",
  });
  expect(
    screen.queryByRole("heading", { name: "Dashboard", level: 1 }),
  ).not.toBeInTheDocument();
  expect(importApplications).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Not now" }));
  expect(
    screen.getByRole("button", { name: "Review migration" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Review migration" }));
  const reopened = await screen.findByRole("dialog", {
    name: "Migrate browser data",
  });
  fireEvent.click(
    within(reopened).getByRole("button", { name: "Confirm migration" }),
  );
  await screen.findByText("Migration verified successfully.");
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
  expect(
    screen.getByRole("row", { name: /Acme Engineer/ }),
  ).toBeInTheDocument();
  expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(raw);
});

it("keeps startup blocked when the API is unavailable and retries", async () => {
  getApplications.mockRejectedValueOnce(new Error("Offline"));
  render(<App />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
  fireEvent.click(screen.getByRole("button", { name: "Retry loading" }));
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
});

it("does not resurrect verified legacy records after a later server deletion", async () => {
  vi.stubGlobal("crypto", webcrypto);
  localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify([legacy]));
  const first = render(<App />);
  const dialog = await screen.findByRole("dialog", {
    name: "Migrate browser data",
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Confirm migration" }),
  );
  await screen.findByText("Migration verified successfully.");
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
  expect(
    localStorage.getItem("smartjob.legacy-migration.verified.v1"),
  ).toBeTruthy();
  first.unmount();
  remote = [];
  render(<App />);
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByText("Total applications").closest("article"),
  ).toHaveTextContent("0");
  expect(importApplications).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

it("retains form input after a failed create", async () => {
  createApplication.mockRejectedValueOnce(new Error("Save failed"));
  render(<App />);
  await screen.findByRole("heading", { name: "Dashboard", level: 1 });
  fireEvent.click(
    screen.getAllByRole("button", { name: /add application/i })[0],
  );
  const dialog = screen.getByRole("dialog", { name: "Add application" });
  fireEvent.change(within(dialog).getByLabelText(/company name/i), {
    target: { value: "Acme" },
  });
  fireEvent.change(within(dialog).getByLabelText(/job title/i), {
    target: { value: "Engineer" },
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Add application" }),
  );
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(
    "Save failed",
  );
  expect(within(dialog).getByLabelText(/company name/i)).toHaveValue("Acme");
  expect(createApplication).toHaveBeenCalledTimes(1);
});
