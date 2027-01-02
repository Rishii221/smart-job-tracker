import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MigrationDialog from "./MigrationDialog.jsx";
import { defaultSettings } from "../../utils/settings.js";

afterEach(cleanup);

it("requires a settings choice before confirming and exposes preview counts", () => {
  const migration = {
    phase: "preview",
    choice: "",
    error: "",
    preview: {
      localCount: 3,
      backendCount: 2,
      ready: [{}],
      identical: [{}],
      conflicts: [],
      invalid: [],
      problems: [],
      demos: 1,
      settings: { ...defaultSettings, theme: "dark" },
      backendSettings: defaultSettings,
      settingsConflict: true,
    },
    confirm: vi.fn(),
    dismiss: vi.fn(),
    refresh: vi.fn(),
    selectChoice: vi.fn(),
  };
  const { rerender } = render(<MigrationDialog migration={migration} />);
  expect(
    screen.getByRole("dialog", { name: "Migrate browser data" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Ready to import").nextSibling).toHaveTextContent(
    "1",
  );
  const confirm = screen.getByRole("button", { name: "Confirm migration" });
  expect(confirm).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Keep server settings"));
  expect(migration.selectChoice).toHaveBeenCalledWith("backend");
  rerender(<MigrationDialog migration={{ ...migration, choice: "backend" }} />);
  expect(confirm).toBeEnabled();
  fireEvent.click(confirm);
  expect(migration.confirm).toHaveBeenCalledOnce();
});

it("hides the dialog while checking and offers retry on errors", () => {
  const refresh = vi.fn();
  const { rerender } = render(
    <MigrationDialog migration={{ phase: "checking" }} />,
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  rerender(
    <MigrationDialog
      migration={{
        phase: "error",
        error: "Offline",
        refresh,
        dismiss: vi.fn(),
      }}
    />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  fireEvent.click(screen.getByRole("button", { name: "Refresh preview" }));
  expect(refresh).toHaveBeenCalledOnce();
});
