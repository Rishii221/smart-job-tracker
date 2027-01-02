import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { renderDashboard } from "../test/testUtils.jsx";

vi.mock("react-chartjs-2", () => ({
  Bar: ({ "aria-label": label }) => <div role="img" aria-label={label} />,
  Doughnut: ({ "aria-label": label }) => <div role="img" aria-label={label} />,
  Line: ({ "aria-label": label }) => <div role="img" aria-label={label} />,
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  localStorage.setItem(
    APPLICATIONS_STORAGE_KEY,
    JSON.stringify(initialApplications),
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function openAnalytics(user) {
  await user.click(screen.getByRole("link", { name: "Analytics" }));
  await screen.findByRole("heading", { level: 1, name: "Analytics" });
}

describe("Analytics page", () => {
  it("navigates to analytics and displays shared data and chart alternatives", async () => {
    const { user } = await renderDashboard();
    await openAnalytics(user);
    expect(screen.getByRole("link", { name: "Analytics" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const stats = screen.getByRole("region", { name: "Analytics statistics" });
    expect(within(stats).getByText("5")).toBeInTheDocument();
    expect(within(stats).getByText("40%")).toBeInTheDocument();
    expect(within(stats).getByText("20%")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Monthly application activity" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Application trend over time" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Conversion funnel" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("View chart data")).toHaveLength(2);
  });

  it("updates all metrics on status and date changes and resets filters", async () => {
    const { user } = await renderDashboard();
    await openAnalytics(user);
    await user.selectOptions(
      screen.getByLabelText("Application status"),
      "Interview",
    );
    const stats = screen.getByRole("region", { name: "Analytics statistics" });
    expect(within(stats).getAllByText("2")).toHaveLength(2);
    expect(within(stats).getByText("100%")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("From date"), {
      target: { value: "2026-12-20" },
    });
    expect(within(stats).getAllByText("1")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(within(stats).getByText("5")).toBeInTheDocument();
    expect(screen.getByLabelText("From date")).toHaveValue("");
    expect(screen.getByLabelText("Application status")).toHaveValue("All");
  });

  it("shows empty states for unmatched filters and empty saved data", async () => {
    localStorage.setItem(APPLICATIONS_STORAGE_KEY, "[]");
    const { user } = await renderDashboard();
    await openAnalytics(user);
    expect(
      screen.getByText("No applications match these filters."),
    ).toBeInTheDocument();
    expect(screen.getAllByText("No activity to display.")).toHaveLength(2);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getAllByText("0%").length).toBeGreaterThan(0);
  });

  it("handles an empty date range and explains reversed dates", async () => {
    const { user } = await renderDashboard();
    await openAnalytics(user);
    fireEvent.change(screen.getByLabelText("From date"), {
      target: { value: "2027-01-01" },
    });
    expect(
      screen.getByText("No applications match these filters."),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("To date"), {
      target: { value: "2026-01-01" },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "end date must be on or after",
    );
  });
});
