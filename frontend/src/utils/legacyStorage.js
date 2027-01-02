import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
  isValidApplicationDate,
  statusColors,
} from "../data/dashboardData.js";
import { isValidEmail, isValidSettings, SETTINGS_KEY } from "./settings.js";

const fields = [
  "id",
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
  "tone",
];
const types = ["Full-time", "Part-time", "Contract", "Internship"];
const demoIds = new Set(initialApplications.map((record) => record.id));
const textFields = [
  "location",
  "salary",
  "description",
  "url",
  "notes",
  "tone",
];

function readValue(storage, key, isEmpty) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { state: "missing", raw };
    let value;
    try {
      value = JSON.parse(raw);
    } catch {
      return { state: "malformed", raw };
    }
    return { state: isEmpty(value) ? "empty" : "populated", raw, value };
  } catch {
    return { state: "unavailable", raw: undefined };
  }
}

// Reading never writes to either legacy key.
export function readLegacyStorage(storage) {
  if (!storage) {
    try {
      storage = window.localStorage;
    } catch {
      return {
        applications: { state: "unavailable" },
        settings: { state: "unavailable" },
      };
    }
  }
  return {
    applications: readValue(
      storage,
      APPLICATIONS_STORAGE_KEY,
      (value) => Array.isArray(value) && !value.length,
    ),
    settings: readValue(
      storage,
      SETTINGS_KEY,
      (value) =>
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        !Object.keys(value).length,
    ),
  };
}

export function validateLegacyApplication(record) {
  if (!record || typeof record !== "object" || Array.isArray(record))
    return "Expected an application object.";
  if (Object.keys(record).some((key) => !fields.includes(key)))
    return "Contains unsupported fields.";
  if (typeof record.id !== "string" || !record.id.trim())
    return "A string ID is required.";
  if (
    typeof record.company !== "string" ||
    !record.company.trim() ||
    typeof record.title !== "string" ||
    !record.title.trim()
  )
    return "Company and title are required.";
  if (
    !types.includes(record.type) ||
    typeof record.status !== "string" ||
    !Object.hasOwn(statusColors, record.status)
  )
    return "Invalid job type or status.";
  const dateValid = (value) =>
    typeof value === "string" &&
    !value.startsWith("0000") &&
    isValidApplicationDate(value);
  if (
    !dateValid(record.applied) ||
    (record.interviewDate != null &&
      record.interviewDate !== "" &&
      !dateValid(record.interviewDate))
  ) {
    return "Invalid date. Use YYYY-MM-DD.";
  }
  if (
    textFields.some(
      (key) => record[key] != null && typeof record[key] !== "string",
    )
  )
    return "Optional fields must be text.";
  if (record.url?.trim()) {
    try {
      const url = new URL(record.url.trim());
      if (
        !/^https?:\/\//i.test(record.url.trim()) ||
        /\s/.test(record.url.trim()) ||
        !url.hostname
      )
        throw new Error();
    } catch {
      return "Job URL must be a valid HTTP or HTTPS URL.";
    }
  }
  return null;
}

// Match the backend's trimming and nullable text serialization. IDs and dates stay unchanged.
export function normalizeLegacyApplication(record) {
  const normalized = {
    id: record.id,
    company: record.company.trim(),
    title: record.title.trim(),
    type: record.type,
    applied: record.applied,
    status: record.status,
    interviewDate: record.interviewDate || "",
  };
  for (const key of textFields) normalized[key] = record[key]?.trim() || "";
  return normalized;
}

export function sameApplication(a, b) {
  try {
    return (
      JSON.stringify(normalizeLegacyApplication(a)) ===
      JSON.stringify(normalizeLegacyApplication(b))
    );
  } catch {
    return false;
  }
}

export function prepareLegacyData(snapshot) {
  const result = {
    records: [],
    invalid: [],
    demos: 0,
    localCount: 0,
    settings: null,
    problems: [],
  };
  const applications = snapshot.applications;
  if (
    ["malformed", "unavailable"].includes(applications.state) ||
    (applications.state === "populated" &&
      !Array.isArray(applications.value)) ||
    (applications.state === "empty" && !Array.isArray(applications.value))
  ) {
    result.problems.push(
      "Saved application storage is malformed or unavailable.",
    );
  } else if (Array.isArray(applications.value)) {
    result.localCount = applications.value.length;
    const seen = new Set();
    const duplicates = new Set();
    for (const row of applications.value) {
      if (typeof row?.id === "string") {
        if (seen.has(row.id)) duplicates.add(row.id);
        seen.add(row.id);
      }
    }
    applications.value.forEach((row, index) => {
      const issue = validateLegacyApplication(row);
      if (duplicates.has(row?.id)) {
        result.invalid.push({ index, message: "Duplicate application ID." });
      } else if (issue) {
        result.invalid.push({ index, message: issue });
      } else if (demoIds.has(row.id)) {
        const original = initialApplications.find(
          (sample) => sample.id === row.id,
        );
        if (sameApplication(row, original)) result.demos++;
        else
          result.invalid.push({
            index,
            message: "Modified demo record requires manual review.",
          });
      } else {
        result.records.push(normalizeLegacyApplication(row));
      }
    });
  }

  const settings = snapshot.settings;
  if (
    settings.state === "populated" &&
    isValidSettings(settings.value) &&
    settings.value.profile.name.trim().length <= 80 &&
    (!settings.value.profile.email ||
      isValidEmail(settings.value.profile.email.trim()))
  ) {
    result.settings = {
      profile: {
        name: settings.value.profile.name.trim(),
        email: settings.value.profile.email.trim(),
      },
      theme: settings.value.theme,
      defaultStatus: settings.value.defaultStatus,
    };
  } else if (settings.state !== "missing") {
    result.problems.push("Saved settings are malformed, empty or unavailable.");
  }
  return result;
}

export function reconcileLegacy(prepared, applications, settings) {
  if (!Array.isArray(applications) || !isValidSettings(settings))
    throw new Error("The API returned invalid migration data.");
  const byId = new Map(applications.map((row) => [row.id, row]));
  if (
    byId.size !== applications.length ||
    applications.some((row) => validateLegacyApplication(row))
  ) {
    throw new Error("The API returned invalid application records.");
  }
  const ready = [];
  const identical = [];
  const conflicts = [];
  for (const row of prepared.records) {
    if (!byId.has(row.id)) ready.push(row);
    else if (sameApplication(row, byId.get(row.id))) identical.push(row);
    else conflicts.push(row);
  }
  const settingsConflict =
    !!prepared.settings &&
    JSON.stringify(prepared.settings) !==
      JSON.stringify({
        profile: {
          name: settings.profile.name.trim(),
          email: settings.profile.email.trim(),
        },
        theme: settings.theme,
        defaultStatus: settings.defaultStatus,
      });
  return {
    ...prepared,
    ready,
    identical,
    conflicts,
    backendCount: applications.length,
    settingsConflict,
    backendSettings: settings,
  };
}

export function sameSnapshot(a, b) {
  return (
    a.applications.raw === b.applications.raw &&
    a.settings.raw === b.settings.raw &&
    a.applications.state === b.applications.state &&
    a.settings.state === b.settings.state
  );
}
