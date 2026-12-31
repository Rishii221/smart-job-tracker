import { isValidApplicationDate } from "../data/dashboardData.js";

export function formatApplicationDate(value) {
  if (!isValidApplicationDate(value)) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${value}T00:00:00Z`));
  } catch {
    return "—";
  }
}
