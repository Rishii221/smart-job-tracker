export const jobTypes = Object.freeze({
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Contract: "CONTRACT",
  Internship: "INTERNSHIP",
});

export const applicationStatuses = Object.freeze({
  Applied: "APPLIED",
  Interview: "INTERVIEW",
  Offer: "OFFER",
  Rejected: "REJECTED",
});

export const themes = Object.freeze({ light: "LIGHT", dark: "DARK" });

export function displayValue(value, values) {
  const entry = Object.entries(values).find(([, identifier]) => identifier === value);
  if (!entry) throw new Error("Unexpected enum value");
  return entry[0];
}
