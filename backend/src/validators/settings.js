import { ApiError } from "../middleware/errors.js";
import { applicationStatuses, displayValue, themes } from "../utils/enums.js";


function invalid(message) {
  throw new ApiError(400, message);
}

function checkObject(value, allowed, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    invalid(label + " must be an object");
  }
  const keys = Object.keys(value);
  if (keys.some((key) => !allowed.includes(key))) invalid("Unknown " + label + " field");
  return keys;
}

export function validateSettingsPatch(body) {
  const keys = checkObject(body, ["profile", "theme", "defaultStatus"], "settings");
  if (!keys.length) invalid("Settings fields are required");
  const data = {};

  if (Object.hasOwn(body, "profile")) {
    const profileKeys = checkObject(body.profile, ["name", "email"], "profile");
    if (!profileKeys.length) invalid("Profile fields are required");
    if (Object.hasOwn(body.profile, "name")) {
      const name = body.profile.name;
      if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
        invalid("Name must contain between 1 and 80 characters");
      }
      data.displayName = name.trim();
    }
    if (Object.hasOwn(body.profile, "email")) {
      const email = body.profile.email;
      if (typeof email !== "string") invalid("Email must be text");
      const trimmed = email.trim();
      if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        invalid("Enter a valid email address");
      }
      data.email = trimmed || null;
    }
  }

  if (Object.hasOwn(body, "theme")) {
    if (typeof body.theme !== "string" || !Object.hasOwn(themes, body.theme)) {
      invalid("Theme must be light or dark");
    }
    data.theme = themes[body.theme];
  }
  if (Object.hasOwn(body, "defaultStatus")) {
    if (typeof body.defaultStatus !== "string" || !Object.hasOwn(applicationStatuses, body.defaultStatus)) {
      invalid("Invalid default status");
    }
    data.defaultStatus = applicationStatuses[body.defaultStatus];
  }
  return data;
}

export function serializeSettings(row) {
  return {
    profile: { name: row.displayName, email: row.email ?? "" },
    theme: displayValue(row.theme, themes),
    defaultStatus: displayValue(row.defaultStatus, applicationStatuses),
  };
}
