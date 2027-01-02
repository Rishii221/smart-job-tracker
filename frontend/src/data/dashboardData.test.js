import { describe, expect, it } from "vitest";
import {
  initialApplications,
  isValidApplicationDate,
  isValidApplicationList,
} from "./dashboardData.js";

describe("application data validation", () => {
  it("accepts valid ISO calendar dates including leap days", () => {
    expect(isValidApplicationDate("2024-02-29")).toBe(true);
    expect(isValidApplicationDate("2026-12-31")).toBe(true);
  });

  it.each([
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
    "2026-2-01",
    "not-a-date",
    "",
  ])("rejects malformed date %s", (date) => {
    expect(isValidApplicationDate(date)).toBe(false);
  });

  it("accepts application lists with unique non-empty IDs", () => {
    expect(isValidApplicationList(initialApplications)).toBe(true);
    expect(
      isValidApplicationList([
        { ...initialApplications[0], id: "unique-application-id" },
      ]),
    ).toBe(true);
  });

  it("rejects a list containing duplicate IDs", () => {
    const duplicateList = [
      initialApplications[0],
      { ...initialApplications[1], id: initialApplications[0].id },
    ];
    expect(isValidApplicationList(duplicateList)).toBe(false);
  });

  it("rejects a list when any saved application has an invalid date", () => {
    const invalidDateList = [
      initialApplications[0],
      { ...initialApplications[1], applied: "2026-02-30" },
    ];
    expect(isValidApplicationList(invalidDateList)).toBe(false);
  });

  it("accepts optional interview dates and rejects invalid values", () => {
    const application = initialApplications[0];
    expect(isValidApplicationList([application])).toBe(true);
    expect(
      isValidApplicationList([{ ...application, interviewDate: "" }]),
    ).toBe(true);
    expect(
      isValidApplicationList([{ ...application, interviewDate: "2028-02-29" }]),
    ).toBe(true);
    expect(
      isValidApplicationList([{ ...application, interviewDate: "2027-02-29" }]),
    ).toBe(false);
    expect(
      isValidApplicationList([{ ...application, interviewDate: null }]),
    ).toBe(false);
  });
});
