import { isValidApplicationList, statusColors } from "../data/dashboardData.js";

export const SETTINGS_KEY = "smartjob.settings.v1";
export const defaultSettings = {
  profile: { name: "Jordan Lee", email: "" },
  theme: "light",
  defaultStatus: "Applied",
};

export function isValidEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidSettings(value) {
  return (
    !!value &&
    typeof value.profile?.name === "string" &&
    !!value.profile.name.trim() &&
    typeof value.profile.email === "string" &&
    (!value.profile.email || isValidEmail(value.profile.email)) &&
    ["light", "dark"].includes(value.theme) &&
    typeof value.defaultStatus === "string" &&
    Object.hasOwn(statusColors, value.defaultStatus)
  );
}

export function createBackup(applications) {
  return JSON.stringify({ version: 1, applications }, null, 2);
}

export function parseBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error("The file does not contain valid JSON.");
  }
  if (backup?.version !== 1 || !isValidApplicationList(backup.applications)) {
    throw new Error("This is not a valid SmartJob application backup.");
  }
  return backup.applications;
}

const csvFields = [
  "company",
  "title",
  "location",
  "type",
  "salary",
  "applied",
  "interviewDate",
  "status",
  "description",
  "url",
  "notes",
  "id",
  "tone",
];

export function createApplicationsCsv(applications) {
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [
    csvFields.join(","),
    ...applications.map((application) =>
      csvFields.map((field) => escape(application[field])).join(","),
    ),
  ].join("\r\n");
}

export function downloadFile(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The file could not be read."));
    reader.readAsText(file);
  });
}
