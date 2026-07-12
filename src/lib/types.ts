import type { ComputedStatus } from "@/lib/progress";
import type { Confidence } from "@/lib/constants";

export interface QuarterDTO {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface TeamObjectiveDTO {
  id: string;
  title: string;
  progress: number;
  status: ComputedStatus;
  teamSlug: string;
  keyResultCount: number;
}

export interface TeamDTO {
  id: string;
  name: string;
  slug: string;
  color: string;
  progress: number;
  status: ComputedStatus;
  objectives: TeamObjectiveDTO[];
}

export interface NeedsAttentionRowDTO {
  krId: string;
  krTitle: string;
  objectiveTitle: string;
  teamName: string;
  teamSlug: string;
  ownerName: string | null;
  reason: "AT_RISK" | "OFF_TRACK" | "STALE";
  progress: number;
  lastCheckInAt: string | null;
}

export interface RecentCheckInDTO {
  id: string;
  value: number;
  confidence: Confidence;
  note: string | null;
  createdAt: string;
  userName: string;
  krTitle: string;
  objectiveTitle: string;
  teamName: string;
  teamSlug: string;
  teamColor: string;
}

export interface WeeklyTrendPointDTO {
  weekNumber: number;
  weekStart: string;
  weekEnd: string;
  actual: number;
  ideal: number;
}

export interface StatusDistributionDTO {
  ON_TRACK: number;
  AT_RISK: number;
  OFF_TRACK: number;
  NONE: number;
}

export interface DashboardData {
  quarter: QuarterDTO;
  quarters: QuarterDTO[];
  teams: TeamDTO[];
  needsAttention: NeedsAttentionRowDTO[];
  recentCheckIns: RecentCheckInDTO[];
  checkInsThisWeek: number;
  weeklyTrend: WeeklyTrendPointDTO[];
  distribution: StatusDistributionDTO;
  deptProgress: number;
  remainingDays: number;
  expected: number;
}
