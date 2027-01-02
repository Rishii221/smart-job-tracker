import { ApiError } from "../middleware/errors.js";
import { validateApplication } from "./application.js";

export function validateApplicationBatch(body, { allowEmpty = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => key !== "applications") ||
      !Array.isArray(body.applications)) {
    throw new ApiError(400, "A valid applications array is required");
  }
  if (!allowEmpty && !body.applications.length) throw new ApiError(400, "Import requires at least one application");

  const seen = new Map();
  const issues = [];
  const records = [];
  body.applications.forEach((record, index) => {
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        typeof record.id !== "string" || !record.id.trim()) {
      issues.push({ index, message: "A non-empty string id is required" });
      return;
    }
    const { id, ...fields } = record;
    if (seen.has(id)) {
      issues.push({ index, id, message: "Duplicate application id", firstIndex: seen.get(id) });
    } else {
      seen.set(id, index);
    }
    try {
      records.push({ id, ...validateApplication(fields) });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      issues.push({ index, id, message: error.message });
    }
  });
  if (issues.length) throw new ApiError(400, "Application batch is invalid", { issues });
  return records;
}

export function validateImportBatch(body) {
  return validateApplicationBatch(body);
}

export function validateReplacementBatch(body) {
  return validateApplicationBatch(body, { allowEmpty: true });
}
