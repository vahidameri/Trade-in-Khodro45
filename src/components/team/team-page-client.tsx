"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ObjectiveCard } from "@/components/team/objective-card";
import { QuarterSelector } from "@/components/dashboard/quarter-selector";
import { EmptyState } from "@/components/ui/empty-state";
import { toPersianDigits } from "@/lib/jalali";
import type { ComputedStatus } from "@/lib/progress";
import type { QuarterDTO } from "@/lib/types";
import { ClipboardList } from "lucide-react";

interface TeamPageClientProps {
  team: { id: string; name: string; slug: string; color: string };
  quarter: QuarterDTO;
  quarters: QuarterDTO[];
  teamProgress: number;
  teamStatus: ComputedStatus;
  objectives: Parameters<typeof ObjectiveCard>[0]["objective"][];
  isTeamLead: boolean;
  canComment: boolean;
}

export function TeamPageClient({ team, quarter, quarters, teamProgress, teamStatus, objectives, isTeamLead, canComment }: TeamPageClientProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ backgroundColor: team.color }}>
            {team.name.slice(0, 2)}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">تیم {team.name}</h1>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge status={teamStatus} />
              <span className="text-sm text-slate-500">{quarter.title}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-left">
            <p className="text-2xl font-bold text-slate-900">{toPersianDigits(teamProgress.toFixed(0))}٪</p>
            <p className="text-xs text-slate-400">پیشرفت کلی تیم</p>
          </div>
          <QuarterSelector quarters={quarters} currentId={quarter.id} />
          {isTeamLead && (
            <Link href="/checkin">
              <Button>
                <ClipboardList className="h-4 w-4" />
                ثبت چک‌این هفتگی
              </Button>
            </Link>
          )}
        </div>
      </div>

      {objectives.length === 0 ? (
        <EmptyState title="هدفی برای این تیم در این فصل تعریف نشده است" description="از پنل مدیریت می‌توانید Objective جدید تعریف کنید." />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {objectives.map((obj) => (
            <ObjectiveCard key={obj.id} objective={obj} canComment={canComment} />
          ))}
        </div>
      )}
    </div>
  );
}
