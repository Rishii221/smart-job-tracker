import { describe, expect, it } from "vitest";
import { initialApplications } from "../data/dashboardData.js";
import {
  createApplicationsCsv,
  createBackup,
  defaultSettings,
  isValidSettings,
  parseBackup,
} from "./settings.js";

describe("settings data", () => {
  it("validates persisted settings", () => {
    expect(isValidSettings(defaultSettings)).toBe(true);
    expect(isValidSettings({ ...defaultSettings, theme: "unknown" })).toBe(
      false,
    );
    expect(
      isValidSettings({ ...defaultSettings, defaultStatus: "unknown" }),
    ).toBe(false);
    expect(
      isValidSettings({ ...defaultSettings, profile: { name: "", email: "" } }),
    ).toBe(false);
    expect(
      isValidSettings({
        ...defaultSettings,
        profile: { name: "Alex", email: "invalid" },
      }),
    ).toBe(false);
  });

  it("round trips backups including empty lists", () => {
    expect(parseBackup(createBackup(initialApplications))).toEqual(
      initialApplications,
    );
    expect(parseBackup(createBackup([]))).toEqual([]);
  });

  it("rejects malformed, unsupported and duplicate-ID backups", () => {
    expect(() => parseBackup("{")).toThrow("valid JSON");
    expect(() => parseBackup('{"version":2,"applications":[]}')).toThrow(
      "valid SmartJob",
    );
    expect(() =>
      parseBackup(
        createBackup([initialApplications[0], initialApplications[0]]),
      ),
    ).toThrow("valid SmartJob");
    expect(() =>
      parseBackup(
        createBackup([{ ...initialApplications[0], applied: "bad" }]),
      ),
    ).toThrow("valid SmartJob");
  });

  it("quotes CSV values containing commas, quotes and newlines", () => {
    const csv = createApplicationsCsv([
      {
        ...initialApplications[0],
        company: 'Acme, "Studio"',
        notes: "First\nSecond",
      },
    ]);
    expect(csv).toContain('"Acme, ""Studio"""');
    expect(csv).toContain('"First\nSecond"');
    expect(csv.split("\r\n")[0]).toContain("interviewDate");
  });
});
