import { fixtureApplications } from "../test/mockWorkspaceApi.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { renderDashboard } from "../test/testUtils.jsx";

const records = [
  {
    ...initialApplications[0],
    applied: "2026-12-10",
    interviewDate: "2026-12-18",
  },
  { ...initialApplications[1], applied: "2026-12-12", interviewDate: "" },
  {
    ...initialApplications[2],
    applied: "2026-11-20",
    interviewDate: "2026-12-20",
  },
];

beforeEach(() => {
  vi.setSystemTime(new Date(2026, 11, 15, 12));
  window.history.replaceState(null, "", "/");
  localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(records));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.useRealTimers();
});

async function openCalendar(user) {
  await user.click(screen.getByRole("link", { name: "Calendar" }));
  await screen.findByRole("heading", { level: 1, name: "Calendar" });
}

describe("Calendar", () => {
  it("navigates months across a year boundary and returns to today", async () => {
    const { user } = await renderDashboard();
    await openCalendar(user);
    expect(screen.getByRole("link", { name: "Calendar" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("heading", { name: "December 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tuesday, December 15, 2026" }),
    ).toHaveAttribute("aria-current", "date");
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(
      screen.getByRole("heading", { name: "January 2027" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(
      screen.getByRole("heading", { name: "November 2026" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(
      screen.getByRole("heading", { name: "December 2026" }),
    ).toBeInTheDocument();
  });

  it("shows application dates, interview dates and upcoming interviews", async () => {
    const { user } = await renderDashboard();
    await openCalendar(user);
    const month = screen.getByRole("region", { name: "December 2026" });
    expect(
      within(month).getByRole("button", {
        name: "Application: Linear, Product Designer",
      }),
    ).toBeInTheDocument();
    expect(
      within(month).getByRole("button", {
        name: "Interview: Linear, Product Designer",
      }),
    ).toBeInTheDocument();
    expect(
      within(month).queryByRole("button", { name: /Application: Figma/ }),
    ).not.toBeInTheDocument();
    const upcoming = screen.getByRole("region", {
      name: "Upcoming interviews",
    });
    expect(
      within(upcoming).getByRole("button", { name: /Interview: Linear/ }),
    ).toBeInTheDocument();
    expect(
      within(upcoming).queryByRole("button", { name: /Figma/ }),
    ).not.toBeInTheDocument();
  });

  it("filters events by application status and shows empty states", async () => {
    const { user } = await renderDashboard();
    await openCalendar(user);
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Event status" }),
      "Applied",
    );
    const month = screen.getByRole("region", { name: "December 2026" });
    expect(
      within(month).getByRole("button", { name: /Application: Notion/ }),
    ).toBeInTheDocument();
    expect(
      within(month).queryByRole("button", { name: /Linear/ }),
    ).not.toBeInTheDocument();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Event status" }),
      "Rejected",
    );
    expect(
      screen.getByText("No events match this month and status filter."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No upcoming interviews match this filter."),
    ).toBeInTheDocument();
  });

  it("opens event details and restores focus on Escape", async () => {
    const { user } = await renderDashboard();
    await openCalendar(user);
    const event = within(
      screen.getByRole("region", { name: "December 2026" }),
    ).getByRole("button", { name: "Interview: Linear, Product Designer" });
    await user.click(event);
    const dialog = screen.getByRole("dialog", { name: "Linear" });
    expect(dialog).toHaveTextContent("Product Designer");
    expect(dialog).toHaveTextContent("Dec 18, 2026");
    expect(
      within(dialog).getByRole("button", { name: "Close event details" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(event).toHaveFocus();
  });

  it("saves an optional interview date from the shared form and displays it on the calendar", async () => {
    const { user } = await renderDashboard();
    await user.click(
      screen.getByRole("button", { name: "Edit Linear, Product Designer" }),
    );
    const form = within(screen.getByRole("dialog"));
    expect(form.getByLabelText("Interview date")).toHaveValue("2026-12-18");
    await user.clear(form.getByLabelText("Interview date"));
    await user.type(form.getByLabelText("Interview date"), "2026-12-22");
    await user.click(form.getByRole("button", { name: "Save changes" }));
    expect(fixtureApplications()[0].interviewDate).toBe("2026-12-22");
    await openCalendar(user);
    await user.click(
      screen.getByRole("button", { name: "Tuesday, December 22, 2026" }),
    );
    const agenda = screen.getByRole("region", {
      name: "Tuesday, December 22, 2026",
    });
    expect(
      within(agenda).getByRole("button", { name: /Interview: Linear/ }),
    ).toBeInTheDocument();
  });

  it("loads older records without interview dates and preserves navigation to My Applications", async () => {
    localStorage.setItem(
      APPLICATIONS_STORAGE_KEY,
      JSON.stringify([initialApplications[0]]),
    );
    const { user } = await renderDashboard();
    await openCalendar(user);
    expect(
      screen.getByText("No upcoming interviews match this filter."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "My Applications" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "My Applications" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Linear, Product Designer" }),
    ).toBeInTheDocument();
  });
});
