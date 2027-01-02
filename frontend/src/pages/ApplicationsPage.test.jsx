import { fixtureApplications } from "../test/mockWorkspaceApi.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import {
  fillRequiredApplicationFields,
  openApplicationForm,
  renderDashboard,
} from "../test/testUtils.jsx";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function openApplications(user) {
  await user.click(screen.getByRole("link", { name: "My Applications" }));
  await screen.findByRole("heading", { level: 1, name: "My Applications" });
}

function tableRows() {
  return within(screen.getByRole("table")).getAllByRole("row").slice(1);
}

describe("My Applications page", () => {
  it("navigates between views and updates the active link", async () => {
    const { user } = await renderDashboard();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await openApplications(user);
    expect(
      screen.getByRole("link", { name: "My Applications" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(tableRows()).toHaveLength(initialApplications.length);
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shares additions, edits and deletions with the dashboard and API", async () => {
    const { user, unmount } = await renderDashboard();
    await openApplications(user);
    const dialog = await openApplicationForm(user);
    await fillRequiredApplicationFields(
      dialog,
      user,
      "Example Studio",
      "Research Lead",
    );
    await user.click(dialog.getByRole("button", { name: "Add application" }));
    await user.click(
      screen.getByRole("button", {
        name: "Edit Example Studio, Research Lead",
      }),
    );
    const edit = within(screen.getByRole("dialog"));
    await user.clear(edit.getByLabelText(/job title/i));
    await user.type(edit.getByLabelText(/job title/i), "Design Lead");
    await user.click(edit.getByRole("button", { name: "Save changes" }));
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { level: 1, name: "Dashboard" });
    expect(
      screen.getByRole("row", { name: /Example Studio Design Lead/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("6");
    unmount();
    const restored = await renderDashboard();
    await openApplications(restored.user);
    await restored.user.click(
      screen.getByRole("button", {
        name: "Delete Example Studio, Design Lead",
      }),
    );
    await restored.user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Delete application",
      }),
    );
    expect(
      screen.queryByRole("row", { name: /Example Studio Design Lead/ }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(fixtureApplications()).toHaveLength(5));
  });

  it("combines search, status and inclusive date filters and clears empty results", async () => {
    const { user } = await renderDashboard();
    await openApplications(user);
    const search = screen.getByPlaceholderText("Search company or job title");
    await user.type(search, "designer");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter applications by status" }),
      "Interview",
    );
    await user.type(screen.getByLabelText("Applied from"), "2026-12-27");
    await user.type(screen.getByLabelText("Applied to"), "2026-12-27");
    expect(tableRows()).toHaveLength(1);
    expect(tableRows()[0]).toHaveTextContent("Linear");
    await user.clear(search);
    await user.type(search, "no matching record");
    expect(
      screen.getByRole("heading", { name: "No applications found" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(tableRows()).toHaveLength(5);
  });

  it("sorts by company, date and status in both directions", async () => {
    const { user } = await renderDashboard();
    await openApplications(user);
    const sort = screen.getByRole("combobox", { name: "Sort by" });
    const order = screen.getByRole("combobox", { name: "Order" });
    expect(tableRows()[0]).toHaveTextContent("Linear");
    await user.selectOptions(sort, "company");
    await user.selectOptions(order, "asc");
    expect(tableRows()[0]).toHaveTextContent("Figma");
    await user.selectOptions(order, "desc");
    expect(tableRows()[0]).toHaveTextContent("Webflow");
    await user.selectOptions(sort, "status");
    expect(tableRows()[0]).toHaveTextContent("Rejected");
    await user.selectOptions(order, "asc");
    expect(tableRows()[0]).toHaveTextContent("Applied");
    await user.selectOptions(sort, "date");
    expect(tableRows()[0]).toHaveTextContent("Webflow");
  });

  it("opens directly on the applications hash with saved data", async () => {
    localStorage.setItem(
      APPLICATIONS_STORAGE_KEY,
      JSON.stringify([initialApplications[0]]),
    );
    window.history.replaceState(null, "", "/#applications");
    await renderDashboard();
    expect(
      await screen.findByRole("heading", { level: 1, name: "My Applications" }),
    ).toBeInTheDocument();
    expect(tableRows()).toHaveLength(1);
  });
});
