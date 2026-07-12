import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { KRRow } from "@/components/team/kr-row";
import { MiniTrendChart } from "@/components/team/mini-trend-chart";
import { CommentThread } from "@/components/team/comment-thread";
import { toPersianDigits } from "@/lib/jalali";
import type { ComputedStatus } from "@/lib/progress";
import type { EnrichedKR } from "@/lib/data";

interface ObjectiveCardData {
  id: string;
  title: string;
  description: string | null;
  progress: number;
  status: ComputedStatus;
  keyResults: (Omit<EnrichedKR, "lastCheckInAt"> & { lastCheckInAt: string | null })[];
  trend: { actual: number; ideal: number }[];
  comments: { id: string; body: string; createdAt: string; userName: string; userRole: string }[];
}

export function ObjectiveCard({ objective, canComment }: { objective: ObjectiveCardData; canComment: boolean }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900">{objective.title}</h3>
            {objective.description && <p className="mt-0.5 text-sm text-slate-500">{objective.description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={objective.status} />
            <span className="text-lg font-bold text-slate-900">{toPersianDigits(objective.progress.toFixed(0))}٪</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <p className="mb-1 text-xs text-slate-400">روند هفتگی</p>
          <MiniTrendChart points={objective.trend} />
        </div>

        <div className="space-y-2">
          {objective.keyResults.map((kr) => (
            <KRRow key={kr.id} kr={kr} />
          ))}
        </div>

        <CommentThread objectiveId={objective.id} initialComments={objective.comments} canComment={canComment} />
      </CardContent>
    </Card>
  );
}
