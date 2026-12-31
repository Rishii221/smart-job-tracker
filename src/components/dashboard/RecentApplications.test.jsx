import { describe, expect, it } from "vitest";
import { formatApplicationDate } from "../../utils/applicationDate.js";

describe("application date display", () => {
  it("formats a valid date for the application table", () => {
    expect(formatApplicationDate("2026-12-31")).toBe("Dec 31, 2026");
  });

  it("returns a safe placeholder for malformed dates", () => {
    expect(formatApplicationDate("not-a-date")).toBe("—");
    expect(formatApplicationDate("2026-02-30")).toBe("—");
  });
});
