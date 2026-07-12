export type MetricType = "PERCENT" | "NUMBER" | "BOOLEAN";
export type ConfidenceLevel = "ON_TRACK" | "AT_RISK" | "OFF_TRACK";
export type ComputedStatus = "ON_TRACK" | "AT_RISK" | "OFF_TRACK";

export interface KRLike {
  metricType: MetricType;
  startValue: number;
  targetValue: number;
  currentValue: number;
  weight: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Progress (0-100) of a single key result based on its metric type. */
export function krProgress(kr: Pick<KRLike, "metricType" | "startValue" | "targetValue" | "currentValue">): number {
  const { metricType, startValue, targetValue, currentValue } = kr;

  if (metricType === "PERCENT") {
    return clamp(currentValue, 0, 100);
  }

  if (metricType === "BOOLEAN") {
    return currentValue > 0 ? 100 : 0;
  }

  // NUMBER — works for both increasing and decreasing targets.
  const denominator = targetValue - startValue;
  if (denominator === 0) {
    return currentValue >= targetValue ? 100 : 0;
  }
  const ratio = ((currentValue - startValue) / denominator) * 100;
  return clamp(ratio, 0, 100);
}

/** Weighted average progress of a set of key results. */
export function objectiveProgress(krs: KRLike[]): number {
  if (krs.length === 0) return 0;
  const totalWeight = krs.reduce((sum, kr) => sum + (kr.weight || 0), 0);
  if (totalWeight === 0) return 0;
  const weighted = krs.reduce((sum, kr) => sum + krProgress(kr) * (kr.weight || 0), 0);
  return weighted / totalWeight;
}

/** Simple mean of objective progress values. */
export function meanProgress(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Expected progress (%) at a point in time, assuming a linear ideal line across the quarter. */
export function expectedProgress(startDate: Date, endDate: Date, asOf: Date = new Date()): number {
  const total = endDate.getTime() - startDate.getTime();
  if (total <= 0) return 100;
  const elapsed = asOf.getTime() - startDate.getTime();
  return clamp((elapsed / total) * 100, 0, 100);
}

/** System-computed status derived from actual vs expected progress. */
export function computedStatus(progress: number, expected: number): ComputedStatus {
  if (progress >= expected - 10) return "ON_TRACK";
  if (progress >= expected - 25) return "AT_RISK";
  return "OFF_TRACK";
}

/** A key result is "stale" if it has had no check-in for more than `staleDays`. */
export function isStale(lastCheckInAt: Date | null, asOf: Date = new Date(), staleDays = 10): boolean {
  if (!lastCheckInAt) return true;
  const diffMs = asOf.getTime() - lastCheckInAt.getTime();
  return diffMs > staleDays * 24 * 60 * 60 * 1000;
}

export function daysLeft(endDate: Date, asOf: Date = new Date()): number {
  const diff = endDate.getTime() - asOf.getTime();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}

export const STATUS_LABELS_FA: Record<ComputedStatus, string> = {
  ON_TRACK: "در مسیر",
  AT_RISK: "در معرض خطر",
  OFF_TRACK: "خارج از مسیر",
};

export const CONFIDENCE_LABELS_FA: Record<ConfidenceLevel, string> = {
  ON_TRACK: "در مسیر",
  AT_RISK: "در معرض خطر",
  OFF_TRACK: "خارج از مسیر",
};

export const STATUS_COLORS: Record<ComputedStatus | "STALE", string> = {
  ON_TRACK: "#16a34a",
  AT_RISK: "#d97706",
  OFF_TRACK: "#dc2626",
  STALE: "#9ca3af",
};
