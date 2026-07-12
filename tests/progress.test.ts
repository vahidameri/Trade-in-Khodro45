import { describe, it, expect } from "vitest";
import { krProgress, objectiveProgress, expectedProgress, computedStatus, isStale } from "@/lib/progress";

describe("krProgress", () => {
  it("returns the value directly for PERCENT metrics", () => {
    expect(krProgress({ metricType: "PERCENT", startValue: 0, targetValue: 100, currentValue: 42 })).toBe(42);
  });

  it("clamps PERCENT values to 0..100", () => {
    expect(krProgress({ metricType: "PERCENT", startValue: 0, targetValue: 100, currentValue: 150 })).toBe(100);
    expect(krProgress({ metricType: "PERCENT", startValue: 0, targetValue: 100, currentValue: -10 })).toBe(0);
  });

  it("computes NUMBER progress for increasing targets", () => {
    expect(krProgress({ metricType: "NUMBER", startValue: 0, targetValue: 200, currentValue: 100 })).toBe(50);
  });

  it("computes NUMBER progress correctly for decreasing targets (e.g. churn reduction)", () => {
    // start=10, target=2 (want to go down), current=6 -> halfway there
    expect(krProgress({ metricType: "NUMBER", startValue: 10, targetValue: 2, currentValue: 6 })).toBe(50);
    expect(krProgress({ metricType: "NUMBER", startValue: 10, targetValue: 2, currentValue: 2 })).toBe(100);
    expect(krProgress({ metricType: "NUMBER", startValue: 10, targetValue: 2, currentValue: 10 })).toBe(0);
  });

  it("returns 0 or 100 for BOOLEAN metrics", () => {
    expect(krProgress({ metricType: "BOOLEAN", startValue: 0, targetValue: 1, currentValue: 0 })).toBe(0);
    expect(krProgress({ metricType: "BOOLEAN", startValue: 0, targetValue: 1, currentValue: 1 })).toBe(100);
  });
});

describe("objectiveProgress", () => {
  it("computes a weighted average across key results", () => {
    const progress = objectiveProgress([
      { metricType: "PERCENT", startValue: 0, targetValue: 100, currentValue: 100, weight: 3 },
      { metricType: "PERCENT", startValue: 0, targetValue: 100, currentValue: 0, weight: 1 },
    ]);
    expect(progress).toBe(75);
  });

  it("returns 0 for an objective with no key results", () => {
    expect(objectiveProgress([])).toBe(0);
  });
});

describe("expectedProgress", () => {
  it("is 0 at the start of the quarter and 100 at the end", () => {
    const start = new Date("2026-09-23T00:00:00Z");
    const end = new Date("2026-12-21T00:00:00Z");
    expect(expectedProgress(start, end, start)).toBe(0);
    expect(expectedProgress(start, end, end)).toBe(100);
  });

  it("is roughly linear at the midpoint", () => {
    const start = new Date("2026-01-01T00:00:00Z");
    const end = new Date("2026-01-11T00:00:00Z");
    const mid = new Date("2026-01-06T00:00:00Z");
    expect(expectedProgress(start, end, mid)).toBe(50);
  });
});

describe("computedStatus", () => {
  it("is ON_TRACK when progress is close to or ahead of expected", () => {
    expect(computedStatus(50, 50)).toBe("ON_TRACK");
    expect(computedStatus(45, 50)).toBe("ON_TRACK");
  });

  it("is AT_RISK when progress trails expected by 10-25 points", () => {
    expect(computedStatus(30, 50)).toBe("AT_RISK");
  });

  it("is OFF_TRACK when progress trails expected by more than 25 points", () => {
    expect(computedStatus(10, 50)).toBe("OFF_TRACK");
  });
});

describe("isStale", () => {
  it("flags a KR with no check-in at all as stale", () => {
    expect(isStale(null)).toBe(true);
  });

  it("flags a KR with no check-in for more than 10 days as stale", () => {
    const now = new Date("2026-10-15T00:00:00Z");
    const last = new Date("2026-10-01T00:00:00Z");
    expect(isStale(last, now, 10)).toBe(true);
  });

  it("does not flag a recently checked-in KR as stale", () => {
    const now = new Date("2026-10-15T00:00:00Z");
    const last = new Date("2026-10-10T00:00:00Z");
    expect(isStale(last, now, 10)).toBe(false);
  });
});
