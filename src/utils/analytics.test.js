import { describe, expect, it } from "vitest";
import {
  calculateAnalytics,
  filterAnalyticsApplications,
  formatPercentage,
} from "./analytics.js";

const records = [
  { status: "Applied", applied: "2026-01-10" },
  { status: "Interview", applied: "2026-02-01" },
  { status: "Offer", applied: "2026-02-01" },
  { status: "Rejected", applied: "2026-03-05" },
  { status: "Interview", applied: "2026-03-10" },
];

describe("analytics calculations", () => {
  it("counts current statuses and calculates rates against the matching total", () => {
    const result = calculateAnalytics(records);
    expect(result.total).toBe(5);
    expect(result.counts).toEqual({
      Applied: 1,
      Interview: 2,
      Offer: 1,
      Rejected: 1,
    });
    expect(result.interviewRate).toBe(40);
    expect(result.offerRate).toBe(20);
    expect(result.distribution.map((item) => item.percentage)).toEqual([
      20, 40, 20, 20,
    ]);
  });

  it("generates chronological monthly counts and cumulative daily trends", () => {
    const result = calculateAnalytics([...records].reverse());
    expect(result.monthly).toEqual({
      labels: ["2026-01", "2026-02", "2026-03"],
      values: [1, 2, 2],
    });
    expect(result.trend).toEqual({
      labels: ["2026-01-10", "2026-02-01", "2026-03-05", "2026-03-10"],
      values: [1, 3, 4, 5],
    });
    expect(records[0].status).toBe("Applied");
  });

  it("returns finite zero values for empty data", () => {
    const result = calculateAnalytics([]);
    expect(result.total).toBe(0);
    expect(result.interviewRate).toBe(0);
    expect(result.offerRate).toBe(0);
    expect(result.monthly).toEqual({ labels: [], values: [] });
    expect(result.trend).toEqual({ labels: [], values: [] });
    expect(result.distribution.every((item) => item.percentage === 0)).toBe(
      true,
    );
  });

  it("formats percentages to at most one decimal place", () => {
    expect(formatPercentage(100 / 3)).toBe("33.3%");
    expect(formatPercentage(0)).toBe("0%");
  });
});

describe("analytics filters", () => {
  it("combines inclusive date boundaries with status", () => {
    expect(
      filterAnalyticsApplications(records, {
        start: "2026-02-01",
        end: "2026-03-05",
        status: "Interview",
      }),
    ).toEqual([records[1]]);
    expect(
      filterAnalyticsApplications(records, {
        start: "2026-02-01",
        end: "2026-02-01",
        status: "All",
      }),
    ).toEqual([records[1], records[2]]);
  });

  it("supports open ranges and returns no matches for reversed ranges", () => {
    expect(
      filterAnalyticsApplications(records, {
        start: "",
        end: "2026-01-10",
        status: "All",
      }),
    ).toEqual([records[0]]);
    expect(
      filterAnalyticsApplications(records, {
        start: "2026-03-10",
        end: "",
        status: "All",
      }),
    ).toEqual([records[4]]);
    expect(
      filterAnalyticsApplications(records, {
        start: "2026-03-10",
        end: "2026-01-10",
        status: "All",
      }),
    ).toEqual([]);
  });
});
