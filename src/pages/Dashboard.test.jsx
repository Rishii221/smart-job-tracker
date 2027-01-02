import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import {
  fillRequiredApplicationFields,
  openApplicationForm,
  renderDashboard,
} from "../test/testUtils.jsx";

vi.mock("react-chartjs-2", () => ({
  Bar: () => null,
  Doughnut: () => null,
  Line: () => null,
}));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("job application dashboard", () => {
  it("shows finite status percentages when the application list is empty", () => {
    localStorage.setItem(APPLICATIONS_STORAGE_KEY, "[]");
    renderDashboard();
    expect(screen.getAllByText("0%")).toHaveLength(4);
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it("focuses dashboard search with the keyboard shortcut and links to analytics", async () => {
    const { user } = renderDashboard();
    await user.keyboard("{Control>}k{/Control}");
    expect(document.activeElement).toHaveAttribute("type", "search");
    await user.click(
      screen.getByRole("link", { name: "View application analytics" }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Analytics" }),
    ).toBeInTheDocument();
  });
  it("adds an application and updates dashboard counts and persisted data", async () => {
    const { user } = renderDashboard();
    const dialog = await openApplicationForm(user);
    await fillRequiredApplicationFields(
      dialog,
      user,
      "Acme Studio",
      "Design Systems Engineer",
    );
    await user.selectOptions(
      dialog.getByLabelText("Application status"),
      "Interview",
    );
    await user.click(dialog.getByRole("button", { name: "Add application" }));

    expect(
      screen.getByRole("row", { name: /Acme Studio Design Systems Engineer/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("6");
    expect(screen.getByText("Interviews").closest("article")).toHaveTextContent(
      "3",
    );
    const saved = JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY));
    expect(saved).toHaveLength(6);
    expect(saved[0]).toMatchObject({
      company: "Acme Studio",
      title: "Design Systems Engineer",
      status: "Interview",
    });
  });

  it("edits an application with prepopulated values", async () => {
    const { user } = renderDashboard();
    await user.click(
      screen.getByRole("button", { name: "Edit Linear, Product Designer" }),
    );
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByLabelText(/company name/i)).toHaveValue("Linear");
    expect(dialog.getByLabelText(/job title/i)).toHaveValue("Product Designer");
    await user.clear(dialog.getByLabelText(/job title/i));
    await user.type(
      dialog.getByLabelText(/job title/i),
      "Staff Product Designer",
    );
    await user.click(dialog.getByRole("button", { name: "Save changes" }));

    expect(
      screen.getByRole("row", { name: /Linear Staff Product Designer/ }),
    ).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).find(
        (item) => item.company === "Linear",
      ).title,
    ).toBe("Staff Product Designer");
  });

  it("requires a company and title", async () => {
    const { user } = renderDashboard();
    const dialog = await openApplicationForm(user);
    await user.click(dialog.getByRole("button", { name: "Add application" }));
    expect(dialog.getByRole("alert")).toHaveTextContent(
      "Company name and job title are required.",
    );
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("5");
  });

  it("rejects an invalid job posting URL", async () => {
    const { user } = renderDashboard();
    const dialog = await openApplicationForm(user);
    await fillRequiredApplicationFields(dialog, user);
    await user.type(dialog.getByLabelText(/job posting url/i), "not a URL");
    await user.click(dialog.getByRole("button", { name: "Add application" }));
    expect(dialog.getByRole("alert")).toHaveTextContent(
      "Enter a valid job posting URL",
    );
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("5");
  });

  it("deletes only after confirmation and updates the dashboard", async () => {
    const { user } = renderDashboard();
    await user.click(
      screen.getByRole("button", { name: "Delete Webflow, UX Researcher" }),
    );
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveAccessibleName("Delete application?");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("row", { name: /Webflow UX Researcher/ }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Delete Webflow, UX Researcher" }),
    );
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Delete application",
      }),
    );
    expect(
      screen.queryByRole("row", { name: /Webflow UX Researcher/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("4");
    expect(
      JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY)),
    ).toHaveLength(4);
  });

  it("searches by company and job title", async () => {
    const { user } = renderDashboard();
    const search = screen.getByPlaceholderText("Search company or job title");
    await user.type(search, "notion");
    expect(
      screen.getByRole("row", { name: /Notion UX Designer/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("row", { name: /Linear Product Designer/ }),
    ).not.toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "researcher");
    expect(
      screen.getByRole("row", { name: /Webflow UX Researcher/ }),
    ).toBeInTheDocument();
  });

  it("filters by status and shows an empty state when no record matches", async () => {
    const { user } = renderDashboard();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter applications by status" }),
      "Offer",
    );
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(
      screen.getByRole("row", { name: /Figma Senior Product Designer/ }),
    ).toBeInTheDocument();
    await user.type(
      screen.getByPlaceholderText("Search company or job title"),
      "no matching company",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter applications by status" }),
      "Rejected",
    );
    expect(
      screen.getByRole("heading", { name: "No applications found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Try adjusting your search or status filter."),
    ).toBeInTheDocument();
  });

  it("focuses the form and returns focus when the dialog closes with Escape", async () => {
    const { user } = renderDashboard();
    const openButton = screen.getAllByRole("button", {
      name: /add application/i,
    })[0];
    await user.click(openButton);
    expect(screen.getByLabelText(/company name/i)).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(openButton).toHaveFocus();
  });

  it("traps focus in the delete confirmation and closes with Escape", async () => {
    const { user } = renderDashboard();
    const deleteButton = screen.getByRole("button", {
      name: "Delete Linear, Product Designer",
    });
    await user.click(deleteButton);
    const dialog = screen.getByRole("alertdialog");
    const cancelButton = within(dialog).getByRole("button", { name: "Cancel" });
    const confirmButton = within(dialog).getByRole("button", {
      name: "Delete application",
    });
    expect(cancelButton).toHaveFocus();
    await user.keyboard("{Tab}");
    expect(confirmButton).toHaveFocus();
    await user.keyboard("{Tab}");
    expect(cancelButton).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteButton).toHaveFocus();
  });

  it("seeds sample records only when there is no saved application data", () => {
    renderDashboard();
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("5");
    expect(JSON.parse(localStorage.getItem(APPLICATIONS_STORAGE_KEY))).toEqual(
      initialApplications,
    );
  });

  it("preserves an invalid saved list and warns instead of overwriting it", async () => {
    const corruptedApplications = [
      initialApplications[0],
      { ...initialApplications[1], id: initialApplications[0].id },
    ];
    const originalStorageValue = JSON.stringify(corruptedApplications);
    localStorage.setItem(APPLICATIONS_STORAGE_KEY, originalStorageValue);
    const dashboard = renderDashboard();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Saved application data is invalid.",
    );
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("0");

    const dialog = await openApplicationForm(dashboard.user);
    await fillRequiredApplicationFields(
      dialog,
      dashboard.user,
      "Recovery Co",
      "Preserved Session Example",
    );
    await dashboard.user.click(
      dialog.getByRole("button", { name: "Add application" }),
    );
    expect(
      screen.getByRole("row", {
        name: /Recovery Co Preserved Session Example/,
      }),
    ).toBeInTheDocument();
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(
      originalStorageValue,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "changes in this session will not be saved",
    );
  });

  it("loads a valid saved application list without replacing it", () => {
    const savedApplications = [
      { ...initialApplications[0], company: "Saved Co" },
    ];
    const savedJson = JSON.stringify(savedApplications);
    localStorage.setItem(APPLICATIONS_STORAGE_KEY, savedJson);
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    renderDashboard();

    expect(
      screen.getByRole("row", { name: /Saved Co Product Designer/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Total applications").closest("article"),
    ).toHaveTextContent("1");
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(savedJson);
    expect(setItem).not.toHaveBeenCalled();
  });
});
