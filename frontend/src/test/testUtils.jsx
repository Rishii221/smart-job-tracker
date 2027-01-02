import { beforeEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";
import { resetWorkspaceFixture } from "./mockWorkspaceApi.js";

// Page tests use an in-memory API fixture. Migration is tested independently.
vi.mock("../hooks/useLegacyMigration.js", () => ({
  default: () => ({ phase: "idle", resolved: true }),
}));
vi.mock(
  "../api/applications.js",
  async () => (await import("./mockWorkspaceApi.js")).mockApplicationsApi,
);
vi.mock(
  "../api/settings.js",
  async () => (await import("./mockWorkspaceApi.js")).mockSettingsApi,
);

beforeEach(resetWorkspaceFixture);

export async function renderDashboard() {
  const result = { user: userEvent.setup(), ...render(<App />) };
  await screen.findByRole("link", { name: "Dashboard", exact: true });
  return result;
}

export async function openApplicationForm(user) {
  await user.click(
    screen.getAllByRole("button", { name: /add application/i })[0],
  );
  return within(screen.getByRole("dialog"));
}

export async function fillRequiredApplicationFields(
  dialog,
  user,
  company = "Acme Studio",
  title = "Product Designer",
) {
  await user.type(dialog.getByLabelText(/company name/i), company);
  await user.type(dialog.getByLabelText(/job title/i), title);
}
