import { prisma } from "@/lib/prisma";
import {
  krProgress,
  objectiveProgress,
  meanProgress,
  expectedProgress,
  computedStatus,
  isStale,
  daysLeft,
  type ComputedStatus,
} from "@/lib/progress";
import { STALE_DAYS, type Confidence } from "@/lib/constants";

export async function getTeamBySlug(slug: string) {
  return prisma.team.findUnique({ where: { slug } });
}

export async function getAllTeams() {
  return prisma.team.findMany({ orderBy: { name: "asc" } });
}

export async function getQuarterList() {
  return prisma.quarter.findMany({ orderBy: { startDate: "desc" } });
}

export async function resolveQuarter(quarterId?: string) {
  if (quarterId) {
    const q = await prisma.quarter.findUnique({ where: { id: quarterId } });
    if (q) return q;
  }
  const active = await prisma.quarter.findFirst({ where: { isActive: true } });
  if (active) return active;
  return prisma.quarter.findFirst({ orderBy: { startDate: "desc" } });
}

async function getObjectivesForQuarter(quarterId: string, teamId?: string) {
  return prisma.objective.findMany({
    where: { quarterId, archived: false, ...(teamId ? { teamId } : {}) },
    orderBy: { order: "asc" },
    include: {
      team: true,
      keyResults: {
        where: { archived: false },
        include: {
          checkIns: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { user: true },
          },
        },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { user: true },
      },
    },
  });
}

export interface EnrichedKR {
  id: string;
  title: string;
  metricType: "PERCENT" | "NUMBER" | "BOOLEAN";
  startValue: number;
  targetValue: number;
  currentValue: number;
  unit: string | null;
  weight: number;
  progress: number;
  computedStatus: ComputedStatus;
  declaredConfidence: Confidence | null;
  differsFromComputed: boolean;
  stale: boolean;
  lastCheckInAt: Date | null;
  lastCheckInBy: string | null;
}

function enrichKeyResult(
  kr: {
    id: string;
    title: string;
    metricType: string;
    startValue: number;
    targetValue: number;
    currentValue: number;
    unit: string | null;
    weight: number;
    checkIns: { createdAt: Date; confidence: string; user: { name: string } }[];
  },
  expected: number,
  asOf: Date
): EnrichedKR {
  const progress = krProgress(kr as any);
  const status = computedStatus(progress, expected);
  const latest = kr.checkIns[0];
  const declaredConfidence = (latest?.confidence as Confidence | undefined) ?? null;
  const lastCheckInAt = latest?.createdAt ?? null;

  return {
    id: kr.id,
    title: kr.title,
    metricType: kr.metricType as EnrichedKR["metricType"],
    startValue: kr.startValue,
    targetValue: kr.targetValue,
    currentValue: kr.currentValue,
    unit: kr.unit,
    weight: kr.weight,
    progress,
    computedStatus: status,
    declaredConfidence,
    differsFromComputed: declaredConfidence !== null && declaredConfidence !== status,
    stale: isStale(lastCheckInAt, asOf, STALE_DAYS),
    lastCheckInAt,
    lastCheckInBy: latest?.user?.name ?? null,
  };
}

export interface EnrichedObjective {
  id: string;
  title: string;
  description: string | null;
  order: number;
  teamId: string;
  teamName: string;
  teamSlug: string;
  teamColor: string;
  progress: number;
  status: ComputedStatus;
  keyResults: EnrichedKR[];
  comments: { id: string; body: string; createdAt: Date; userName: string; userRole: string }[];
}

export async function getEnrichedObjectives(quarterId: string, quarter: { startDate: Date; endDate: Date }, teamId?: string) {
  const asOf = new Date();
  const expected = expectedProgress(quarter.startDate, quarter.endDate, asOf);
  const objectives = await getObjectivesForQuarter(quarterId, teamId);

  const enriched: EnrichedObjective[] = objectives.map((obj) => {
    const krs = obj.keyResults.map((kr) => enrichKeyResult(kr as any, expected, asOf));
    const progress = objectiveProgress(krs);
    return {
      id: obj.id,
      title: obj.title,
      description: obj.description,
      order: obj.order,
      teamId: obj.teamId,
      teamName: obj.team.name,
      teamSlug: obj.team.slug,
      teamColor: obj.team.color,
      progress,
      status: computedStatus(progress, expected),
      keyResults: krs,
      comments: obj.comments.map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt,
        userName: c.user.name,
        userRole: c.user.role,
      })),
    };
  });

  return { objectives: enriched, expected, asOf };
}

export interface TeamProgress {
  id: string;
  name: string;
  slug: string;
  color: string;
  progress: number;
  status: ComputedStatus;
  objectives: EnrichedObjective[];
}

export async function getTeamsWithProgress(quarterId: string, quarter: { startDate: Date; endDate: Date }) {
  const teams = await prisma.team.findMany({ orderBy: { name: "asc" } });
  const { objectives, expected } = await getEnrichedObjectives(quarterId, quarter);

  const teamProgress: TeamProgress[] = teams.map((team) => {
    const teamObjectives = objectives.filter((o) => o.teamId === team.id);
    const progress = meanProgress(teamObjectives.map((o) => o.progress));
    return {
      id: team.id,
      name: team.name,
      slug: team.slug,
      color: team.color,
      progress,
      status: computedStatus(progress, expected),
      objectives: teamObjectives,
    };
  });

  return { teams: teamProgress, expected };
}

export interface NeedsAttentionRow {
  krId: string;
  krTitle: string;
  objectiveTitle: string;
  teamName: string;
  teamSlug: string;
  ownerName: string | null;
  reason: "AT_RISK" | "OFF_TRACK" | "STALE";
  progress: number;
  lastCheckInAt: Date | null;
}

export function buildNeedsAttention(teams: TeamProgress[]): NeedsAttentionRow[] {
  const rows: NeedsAttentionRow[] = [];
  for (const team of teams) {
    for (const obj of team.objectives) {
      for (const kr of obj.keyResults) {
        const confidence = kr.declaredConfidence ?? kr.computedStatus;
        let reason: NeedsAttentionRow["reason"] | null = null;
        if (kr.stale) reason = "STALE";
        else if (confidence === "OFF_TRACK") reason = "OFF_TRACK";
        else if (confidence === "AT_RISK") reason = "AT_RISK";

        if (reason) {
          rows.push({
            krId: kr.id,
            krTitle: kr.title,
            objectiveTitle: obj.title,
            teamName: team.name,
            teamSlug: team.slug,
            ownerName: kr.lastCheckInBy,
            reason,
            progress: kr.progress,
            lastCheckInAt: kr.lastCheckInAt,
          });
        }
      }
    }
  }
  const priority = { STALE: 0, OFF_TRACK: 1, AT_RISK: 2 };
  return rows.sort((a, b) => priority[a.reason] - priority[b.reason]);
}

export async function getRecentCheckIns(quarterId: string, limit = 15) {
  const checkIns = await prisma.checkIn.findMany({
    where: { keyResult: { objective: { quarterId } } },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      user: true,
      keyResult: { include: { objective: { include: { team: true } } } },
    },
  });

  return checkIns.map((c) => ({
    id: c.id,
    value: c.value,
    confidence: c.confidence as Confidence,
    note: c.note,
    createdAt: c.createdAt,
    userName: c.user.name,
    krTitle: c.keyResult.title,
    objectiveTitle: c.keyResult.objective.title,
    teamName: c.keyResult.objective.team.name,
    teamSlug: c.keyResult.objective.team.slug,
    teamColor: c.keyResult.objective.team.color,
  }));
}

export async function countCheckInsThisWeek(quarterId: string) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  return prisma.checkIn.count({
    where: {
      keyResult: { objective: { quarterId } },
      createdAt: { gte: weekAgo, lte: now },
    },
  });
}

export interface WeeklyTrendPoint {
  weekNumber: number;
  weekStart: Date;
  weekEnd: Date;
  actual: number;
  ideal: number;
}

/**
 * Builds a weekly actual-vs-ideal progress series for a set of key results, using
 * check-in history (not the real wall clock) so the chart is meaningful regardless
 * of when it is viewed relative to the quarter's real calendar dates.
 */
export async function getWeeklyTrend(
  quarterId: string,
  quarter: { startDate: Date; endDate: Date },
  filter?: { teamId?: string; objectiveId?: string }
): Promise<WeeklyTrendPoint[]> {
  const objectives = await prisma.objective.findMany({
    where: {
      quarterId,
      archived: false,
      ...(filter?.teamId ? { teamId: filter.teamId } : {}),
      ...(filter?.objectiveId ? { id: filter.objectiveId } : {}),
    },
    include: {
      keyResults: {
        where: { archived: false },
        include: { checkIns: { orderBy: { createdAt: "asc" } } },
      },
    },
  });

  const allKRs = objectives.flatMap((o) => o.keyResults);
  if (allKRs.length === 0) return [];

  const totalDays = Math.max(1, Math.round((quarter.endDate.getTime() - quarter.startDate.getTime()) / 86400000));
  const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));

  let lastDataWeek = 0;
  for (const kr of allKRs) {
    for (const ci of kr.checkIns) {
      const w = Math.ceil((ci.createdAt.getTime() - quarter.startDate.getTime()) / (7 * 86400000));
      if (w > lastDataWeek) lastDataWeek = w;
    }
  }
  const weeksToRender = Math.min(totalWeeks, Math.max(lastDataWeek, 1));

  const points: WeeklyTrendPoint[] = [];
  for (let week = 1; week <= weeksToRender; week++) {
    const weekEnd = new Date(quarter.startDate.getTime() + week * 7 * 86400000);
    const weekStart = new Date(quarter.startDate.getTime() + (week - 1) * 7 * 86400000);
    const ideal = expectedProgress(quarter.startDate, quarter.endDate, weekEnd);

    const krProgresses = allKRs.map((kr) => {
      const checkInsUpToWeek = kr.checkIns.filter((c) => c.createdAt <= weekEnd);
      const value = checkInsUpToWeek.length > 0 ? checkInsUpToWeek[checkInsUpToWeek.length - 1].value : kr.startValue;
      return krProgress({ ...kr, currentValue: value } as any) * kr.weight;
    });
    const totalWeight = allKRs.reduce((sum, kr) => sum + kr.weight, 0) || 1;
    const actual = krProgresses.reduce((sum, p) => sum + p, 0) / totalWeight;

    points.push({ weekNumber: week, weekStart, weekEnd, actual, ideal });
  }

  return points;
}

export function statusDistribution(teams: TeamProgress[]) {
  const dist = { ON_TRACK: 0, AT_RISK: 0, OFF_TRACK: 0, NONE: 0 };
  for (const team of teams) {
    for (const obj of team.objectives) {
      for (const kr of obj.keyResults) {
        if (!kr.lastCheckInAt) {
          dist.NONE += 1;
        } else {
          const c = kr.declaredConfidence ?? kr.computedStatus;
          dist[c] += 1;
        }
      }
    }
  }
  return dist;
}

export { daysLeft };
