import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { defaultSettings, SETTINGS_KEY } from "./settings.js";
import {
  prepareLegacyData,
  readLegacyStorage,
  reconcileLegacy,
  sameApplication,
} from "./legacyStorage.js";

const application = {
  id: "legacy-1",
  company: " Acme ",
  title: "Engineer",
  type: "Full-time",
  applied: "2024-02-29",
  interviewDate: "2024-03-01",
  status: "Applied",
  location: "",
  salary: "",
  description: "",
  url: "https://example.com/job",
  notes: "",
  tone: "indigo",
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function store(applications, settings) {
  if (applications !== undefined)
    localStorage.setItem(
      APPLICATIONS_STORAGE_KEY,
      JSON.stringify(applications),
    );
  if (settings !== undefined)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

describe("legacy storage inspection", () => {
  it("distinguishes missing, empty and malformed data without writing", () => {
    expect(readLegacyStorage().applications.state).toBe("missing");
    store([]);
    expect(readLegacyStorage().applications.state).toBe("empty");
    localStorage.setItem(APPLICATIONS_STORAGE_KEY, "{broken");
    const write = vi.spyOn(Storage.prototype, "setItem");
    const snapshot = readLegacyStorage();
    expect(snapshot.applications.state).toBe("malformed");
    expect(prepareLegacyData(snapshot).problems).toHaveLength(1);
    expect(write).not.toHaveBeenCalled();
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe("{broken");
  });

  it("preserves IDs and date-only values while normalizing text", () => {
    store([application], defaultSettings);
    const before = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    const prepared = prepareLegacyData(readLegacyStorage());
    expect(prepared.records[0]).toMatchObject({
      id: "legacy-1",
      company: "Acme",
      applied: "2024-02-29",
      interviewDate: "2024-03-01",
    });
    expect(prepared.settings).toEqual(defaultSettings);
    expect(localStorage.getItem(APPLICATIONS_STORAGE_KEY)).toBe(before);
  });

  it("reports invalid records and every duplicate instead of dropping them silently", () => {
    store([
      application,
      { ...application },
      { ...application, id: "bad", applied: "2023-02-29" },
      null,
    ]);
    const prepared = prepareLegacyData(readLegacyStorage());
    expect(prepared.records).toHaveLength(0);
    expect(prepared.invalid.map((issue) => issue.index)).toEqual([0, 1, 2, 3]);
  });

  it("excludes seeded demos and flags modified demo IDs for review", () => {
    store([
      ...initialApplications,
      { ...initialApplications[0], title: "Edited" },
    ]);
    let prepared = prepareLegacyData(readLegacyStorage());
    expect(prepared.invalid).toHaveLength(2);
    store([...initialApplications, application]);
    prepared = prepareLegacyData(readLegacyStorage());
    expect(prepared.demos).toBe(initialApplications.length);
    expect(prepared.records.map((row) => row.id)).toEqual([application.id]);
    store([{ ...initialApplications[0], title: "Edited" }]);
    expect(prepareLegacyData(readLegacyStorage()).invalid[0].message).toMatch(
      /demo/,
    );
  });

  it("reconciles empty and populated backends by ID without modifying storage", () => {
    store([application], defaultSettings);
    const prepared = prepareLegacyData(readLegacyStorage());
    expect(reconcileLegacy(prepared, [], defaultSettings).ready).toHaveLength(
      1,
    );
    expect(
      reconcileLegacy(
        prepared,
        [{ ...application, company: "Acme" }],
        defaultSettings,
      ).identical,
    ).toHaveLength(1);
    expect(
      reconcileLegacy(
        prepared,
        [{ ...application, title: "Different" }],
        defaultSettings,
      ).conflicts,
    ).toHaveLength(1);
    expect(
      sameApplication(application, { ...application, company: "Acme" }),
    ).toBe(true);
  });
});
