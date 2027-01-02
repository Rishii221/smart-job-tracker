import { isValidApplicationDate } from "../data/dashboardData.js";

export function localDateKey(date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthStart(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
}

export function calendarCells(month) {
  const first = monthStart(month);
  const days = new Date(
    first.getFullYear(),
    first.getMonth() + 1,
    0,
    12,
  ).getDate();
  const leading = first.getDay();
  const cellCount = Math.ceil((leading + days) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - leading + 1;
    if (day < 1 || day > days) return null;
    return localDateKey(
      new Date(first.getFullYear(), first.getMonth(), day, 12),
    );
  });
}

export function calendarEvents(applications) {
  return applications.flatMap((application) => {
    const events = [];
    if (isValidApplicationDate(application.applied)) {
      events.push({
        id: `${application.id}:application`,
        date: application.applied,
        type: "Application",
        application,
      });
    }
    if (
      application.interviewDate &&
      isValidApplicationDate(application.interviewDate)
    ) {
      events.push({
        id: `${application.id}:interview`,
        date: application.interviewDate,
        type: "Interview",
        application,
      });
    }
    return events;
  });
}

export function formatCalendarDay(key) {
  if (!isValidApplicationDate(key)) return "";
  const [year, month, day] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day, 12));
}

export function formatMonth(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}
