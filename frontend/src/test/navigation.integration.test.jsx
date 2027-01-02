import { fixtureApplications } from "./mockWorkspaceApi.js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { APPLICATIONS_STORAGE_KEY } from "../data/dashboardData.js";
import { localDateKey } from "../utils/calendarDates.js";
import {
  fillRequiredApplicationFields,
  openApplicationForm,
  renderDashboard,
} from "./testUtils.jsx";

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

it("shares a new application across navigation and reloads", async () => {
  const { user, unmount } = await renderDashboard();
  const form = await openApplicationForm(user);
  await fillRequiredApplicationFields(form, user, "QA Studio", "QA Designer");
  await user.selectOptions(
    form.getByLabelText("Application status"),
    "Interview",
  );
  fireEvent.change(form.getByLabelText("Interview date"), {
    target: { value: localDateKey(new Date()) },
  });
  await user.click(form.getByRole("button", { name: "Add application" }));

  async function navigate(name) {
    const link = screen.getByRole("link", { name, exact: true });
    await user.click(link);
    await screen.findByRole("heading", { level: 1, name });
    expect(link).toHaveAttribute("aria-current", "page");
  }

  await navigate("My Applications");
  expect(
    screen.getByRole("row", { name: /QA Studio QA Designer/ }),
  ).toBeInTheDocument();
  await navigate("Calendar");
  const upcoming = screen.getByRole("region", { name: "Upcoming interviews" });
  expect(
    within(upcoming).getByRole("button", { name: /Interview: QA Studio/ }),
  ).toBeInTheDocument();
  await navigate("Analytics");
  expect(
    within(
      screen.getByRole("region", { name: "Analytics statistics" }),
    ).getByText("6"),
  ).toBeInTheDocument();
  await navigate("Settings");
  expect(fixtureApplications()).toHaveLength(6);
  unmount();
  window.history.replaceState(null, "", "/#dashboard");
  await renderDashboard();
  expect(
    screen.getByRole("row", { name: /QA Studio QA Designer/ }),
  ).toBeInTheDocument();
}, 20000);
