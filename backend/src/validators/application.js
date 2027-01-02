import { ApiError } from "../middleware/errors.js";

import { applicationStatuses, displayValue, jobTypes } from "../utils/enums.js";
export { applicationStatuses, jobTypes } from "../utils/enums.js";

const required = ["company", "title", "type", "applied"];
const optionalText = ["location", "salary", "description", "url", "notes", "tone"];
const allowed = new Set([...required, ...optionalText, "status", "interviewDate"]);

function invalid(message) {
  throw new ApiError(400, message);
}

export function dateOnly(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    invalid(field + " must be a valid YYYY-MM-DD date");
  }
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    invalid(field + " must be a valid YYYY-MM-DD date");
  }
  return date;
}

function enumValue(value, field, values) {
  if (typeof value !== "string" || !Object.hasOwn(values, value)) {
    invalid(field + " has an invalid value");
  }
  return values[value];
}

export function validateApplication(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    invalid("Application must be an object");
  }
  const keys = Object.keys(body);
  if (keys.some((key) => !allowed.has(key))) invalid("Unknown application field");
  if (!keys.length) invalid("Application fields are required");
  if (!partial && required.some((key) => !Object.hasOwn(body, key))) {
    invalid("Company, title, type and applied are required");
  }

  const result = {};
  for (const key of keys) {
    const value = body[key];
    if (key === "company" || key === "title") {
      if (typeof value !== "string" || !value.trim()) invalid(key + " is required");
      result[key] = value.trim();
    } else if (key === "type") {
      result.type = enumValue(value, key, jobTypes);
    } else if (key === "status") {
      result.status = enumValue(value, key, applicationStatuses);
    } else if (key === "applied") {
      result.applied = dateOnly(value, key);
    } else if (key === "interviewDate") {
      result.interviewDate = value === null || value === "" ? null : dateOnly(value, key);
    } else {
      if (value !== null && typeof value !== "string") invalid(key + " must be text");
      const text = value?.trim() || null;
      if (key === "url" && text) {
        if (!/^https?:\/\//i.test(text) || /\s/.test(text)) invalid("url must be a valid HTTP or HTTPS URL");
        let parsed;
        try { parsed = new URL(text); } catch { invalid("url must be a valid HTTP or HTTPS URL"); }
        if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
          invalid("url must be a valid HTTP or HTTPS URL");
        }
      }
      result[key] = text;
    }
  }
  return result;
}

export function serializeApplication(row) {
  return {
    id: row.id,
    company: row.company,
    title: row.title,
    location: row.location ?? "",
    type: displayValue(row.type, jobTypes),
    salary: row.salary ?? "",
    applied: row.applied.toISOString().slice(0, 10),
    interviewDate: row.interviewDate?.toISOString().slice(0, 10) ?? "",
    status: displayValue(row.status, applicationStatuses),
    description: row.description ?? "",
    url: row.url ?? "",
    notes: row.notes ?? "",
    tone: row.tone ?? "",
  };
}
