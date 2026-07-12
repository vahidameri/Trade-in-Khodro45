import { getSession } from "@/lib/auth";
import { resolveQuarter, getEnrichedObjectives, getTeamBySlug } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckinForm } from "@/components/checkin/checkin-form";
import { ShieldAlert } from "lucide-react";

export default async function CheckinPage() {
  const session = await getSession();

  if (!session?.user || session.user.role !== "TEAM_LEAD" || !session.user.teamId) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-10 w-10" />}
        title="دسترسی غیرمجاز"
        description="ثبت چک‌این هفتگی فقط برای مسئولین تیم و صرفاً برای KRهای تیم خودشان امکان‌پذیر است."
      />
    );
  }

  const team = await prisma.team.findUnique({ where: { id: session.user.teamId } });
  const quarter = await resolveQuarter();

  if (!team || !quarter) {
    return <EmptyState title="فصل فعالی یافت نشد" description="لطفاً با مدیر سیستم تماس بگیرید." />;
  }

  const { objectives } = await getEnrichedObjectives(quarter.id, quarter, team.id);

  const rows = objectives.flatMap((obj) =>
    obj.keyResults.map((kr) => ({
      keyResultId: kr.id,
      krTitle: kr.title,
      objectiveTitle: obj.title,
      metricType: kr.metricType,
      unit: kr.unit,
      previousValue: kr.currentValue,
      previousConfidence: kr.declaredConfidence,
      startValue: kr.startValue,
      targetValue: kr.targetValue,
    }))
  );

  if (rows.length === 0) {
    return (
      <EmptyState
        title="نتیجه کلیدی‌ای برای ثبت چک‌این وجود ندارد"
        description="ابتدا باید Objective و KR برای تیم شما در این فصل تعریف شود."
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">ثبت چک‌این هفتگی — تیم {team.name}</h1>
        <p className="text-sm text-slate-500">{quarter.title} — همه نتایج کلیدی تیم را یک‌جا به‌روزرسانی کنید.</p>
      </div>
      <CheckinForm rows={rows} />
    </div>
  );
}
