import {
  resolveQuarter,
  getQuarterList,
  getTeamsWithProgress,
  buildNeedsAttention,
  getRecentCheckIns,
  countCheckInsThisWeek,
  getWeeklyTrend,
  statusDistribution,
  daysLeft,
} from "@/lib/data";
import { meanProgress } from "@/lib/progress";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { EmptyState } from "@/components/ui/empty-state";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { quarterId?: string };
}) {
  const quarter = await resolveQuarter(searchParams.quarterId);

  if (!quarter) {
    return (
      <EmptyState
        title="هیچ فصلی تعریف نشده است"
        description="برای شروع، از پنل مدیریت یک فصل کاری ایجاد کنید."
      />
    );
  }

  const [quarters, { teams, expected }, recentCheckIns, checkInsThisWeek, weeklyTrend] = await Promise.all([
    getQuarterList(),
    getTeamsWithProgress(quarter.id, quarter),
    getRecentCheckIns(quarter.id, 15),
    countCheckInsThisWeek(quarter.id),
    getWeeklyTrend(quarter.id, quarter),
  ]);

  const needsAttention = buildNeedsAttention(teams);
  const distribution = statusDistribution(teams);
  const deptProgress = meanProgress(teams.map((t) => t.progress));
  const remainingDays = daysLeft(quarter.endDate);

  const data = {
    quarter: {
      id: quarter.id,
      title: quarter.title,
      startDate: quarter.startDate.toISOString(),
      endDate: quarter.endDate.toISOString(),
      isActive: quarter.isActive,
    },
    quarters: quarters.map((q) => ({
      id: q.id,
      title: q.title,
      startDate: q.startDate.toISOString(),
      endDate: q.endDate.toISOString(),
      isActive: q.isActive,
    })),
    teams: teams.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      color: t.color,
      progress: t.progress,
      status: t.status,
      objectives: t.objectives.map((o) => ({
        id: o.id,
        title: o.title,
        progress: o.progress,
        status: o.status,
        teamSlug: o.teamSlug,
        keyResultCount: o.keyResults.length,
      })),
    })),
    needsAttention: needsAttention.map((r) => ({
      ...r,
      lastCheckInAt: r.lastCheckInAt?.toISOString() ?? null,
    })),
    recentCheckIns: recentCheckIns.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    })),
    checkInsThisWeek,
    weeklyTrend: weeklyTrend.map((p) => ({
      ...p,
      weekStart: p.weekStart.toISOString(),
      weekEnd: p.weekEnd.toISOString(),
    })),
    distribution,
    deptProgress,
    remainingDays,
    expected,
  };

  return <DashboardClient data={data} />;
}
