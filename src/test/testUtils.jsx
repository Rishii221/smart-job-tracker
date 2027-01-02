import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";

export function renderDashboard() {
  return { user: userEvent.setup(), ...render(<App />) };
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
