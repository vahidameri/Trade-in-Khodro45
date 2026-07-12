import { notFound } from "next/navigation";
import { getTeamBySlug, resolveQuarter, getEnrichedObjectives, getWeeklyTrend, getQuarterList } from "@/lib/data";
import { meanProgress, computedStatus } from "@/lib/progress";
import { getSession } from "@/lib/auth";
import { TeamPageClient } from "@/components/team/team-page-client";

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { quarterId?: string };
}) {
  const team = await getTeamBySlug(params.slug);
  if (!team) notFound();

  const [session, quarter, quarters] = await Promise.all([getSession(), resolveQuarter(searchParams.quarterId), getQuarterList()]);

  if (!quarter) notFound();

  const { objectives, expected } = await getEnrichedObjectives(quarter.id, quarter, team.id);
  const teamProgress = meanProgress(objectives.map((o) => o.progress));
  const teamStatus = computedStatus(teamProgress, expected);

  const objectivesWithTrend = await Promise.all(
    objectives.map(async (obj) => {
      const trend = await getWeeklyTrend(quarter.id, quarter, { objectiveId: obj.id });
      return {
        id: obj.id,
        title: obj.title,
        description: obj.description,
        progress: obj.progress,
        status: obj.status,
        comments: obj.comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
        keyResults: obj.keyResults.map((kr) => ({
          ...kr,
          lastCheckInAt: kr.lastCheckInAt?.toISOString() ?? null,
        })),
        trend: trend.map((p) => ({ ...p, weekStart: p.weekStart.toISOString(), weekEnd: p.weekEnd.toISOString() })),
      };
    })
  );

  const isTeamLead = session?.user?.role === "TEAM_LEAD" && session.user.teamId === team.id;
  const canComment = session?.user?.role === "ADMIN" || session?.user?.role === "EXECUTIVE";

  return (
    <TeamPageClient
      team={{ id: team.id, name: team.name, slug: team.slug, color: team.color }}
      quarter={{ id: quarter.id, title: quarter.title, startDate: quarter.startDate.toISOString(), endDate: quarter.endDate.toISOString(), isActive: quarter.isActive }}
      quarters={quarters.map((q) => ({ id: q.id, title: q.title, startDate: q.startDate.toISOString(), endDate: q.endDate.toISOString(), isActive: q.isActive }))}
      teamProgress={teamProgress}
      teamStatus={teamStatus}
      objectives={objectivesWithTrend}
      isTeamLead={isTeamLead}
      canComment={canComment}
    />
  );
}
