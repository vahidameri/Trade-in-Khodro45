// SQLite has no native Prisma enum support, so Role / MetricType / Confidence are
// stored as plain strings in the database and constrained here at the app layer.

export const ROLES = ["ADMIN", "EXECUTIVE", "TEAM_LEAD"] as const;
export type Role = (typeof ROLES)[number];

export const METRIC_TYPES = ["PERCENT", "NUMBER", "BOOLEAN"] as const;
export type MetricType = (typeof METRIC_TYPES)[number];

export const CONFIDENCE_LEVELS = ["ON_TRACK", "AT_RISK", "OFF_TRACK"] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export const ROLE_LABELS_FA: Record<Role, string> = {
  ADMIN: "راهبر",
  EXECUTIVE: "مدیر ارشد",
  TEAM_LEAD: "مسئول تیم",
};

export const METRIC_TYPE_LABELS_FA: Record<MetricType, string> = {
  PERCENT: "درصدی",
  NUMBER: "عددی",
  BOOLEAN: "بله/خیر",
};

export const STALE_DAYS = 10;
