import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { SETTINGS_KEY, createBackup, downloadFile } from "../utils/settings.js";
import { renderDashboard, openApplicationForm } from "../test/testUtils.jsx";

vi.mock("../utils/settings.js", async (importOriginal) => ({
  ...(await importOriginal()),
  downloadFile: vi.fn(),
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/#settings");
  localStorage.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("Settings page", () => {
  it("validates and saves profile details and displays the name on the dashboard", async () => {
    const { user } = renderDashboard();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await user.click(screen.getByRole("button", { name: "Save profile" }));
    expect(
      screen.getByText("Enter a valid email address."),
    ).toBeInTheDocument();
    const name = screen.getByLabelText("Display name");
    await user.clear(name);
    await user.type(name, "Alex Morgan");
    await user.type(screen.getByLabelText("Email address"), "alex@example.com");
    await user.click(screen.getByRole("button", { name: "Save profile" }));
    expect(screen.getByRole("status")).toHaveTextContent("Profile saved");
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)).profile.name).toBe(
      "Alex Morgan",
    );
    await user.click(
      screen.getByRole("link", { name: "Dashboard", exact: true }),
    );
    expect(
      await screen.findByRole("link", { name: "Edit profile for Alex Morgan" }),
    ).toBeInTheDocument();
  });

  it("persists theme and default status across remounts and uses the default in new forms", async () => {
    const { user, unmount } = renderDashboard();
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    await user.selectOptions(
      screen.getByLabelText("Default application status"),
      "Interview",
    );
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    unmount();
    const next = renderDashboard();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(screen.getByLabelText("Default application status")).toHaveValue(
      "Interview",
    );
    await next.user.click(
      screen.getByRole("link", { name: "Dashboard", exact: true }),
    );
    const dialog = await openApplicationForm(next.user);
    expect(dialog.getByLabelText("Application status")).toHaveValue(
      "Interview",
    );
  });

  it("exports JSON and CSV from the current application list", async () => {
    const { user } = renderDashboard();
    await user.click(screen.getByRole("button", { name: "Export JSON" }));
    expect(downloadFile).toHaveBeenCalledWith(
      createBackup(initialApplications),
      "smartjob-applications.json",
      "application/json",
    );
    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(downloadFile).toHaveBeenLastCalledWith(
      expect.stringContaining("company,title"),
      "smartjob-applications.csv",
      "text/csv;charset=utf-8",
    );
  });

  it("rejects invalid imports without changing existing records", async () => {
    const { user } = renderDashboard();
    const original = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    await user.upload(
      screen.getByLabelText("Import JSON backup"),
      new File(["{bad"], "backup.json", { type: "application/json" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("valid JSON");
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(original);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("validates and confirms imports before replacing shared records", async () => {
    const { user } = renderDashboard();
    await user.upload(
      screen.getByLabelText("Import JSON backup"),
      new File([createBackup([initialApplications[1]])], "backup.json", {
        type: "application/json",
      }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY)),
    ).toHaveLength(5);
    await user.click(
      within(dialog).getByRole("button", { name: "Confirm import" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("imported");
    expect(JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY))).toEqual([
      initialApplications[1],
    ]);
    await user.click(
      screen.getByRole("link", { name: "Dashboard", exact: true }),
    );
    expect(await screen.findByText("Notion")).toBeInTheDocument();
  });

  it("requires confirmation before clearing and persists the empty list", async () => {
    const { user } = renderDashboard();
    await user.click(
      screen.getByRole("button", { name: "Clear all application data" }),
    );
    let dialog = screen.getByRole("alertdialog");
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(
      JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY)),
    ).toHaveLength(5);
    await user.click(
      screen.getByRole("button", { name: "Clear all application data" }),
    );
    dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Clear applications" }),
    );
    await waitFor(() =>
      expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe("[]"),
    );
    expect(screen.getByRole("status")).toHaveTextContent("cleared");
  });
});
