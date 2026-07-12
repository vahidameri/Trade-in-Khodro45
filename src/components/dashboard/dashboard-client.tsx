"use client";

import { useState } from "react";
import { DashboardData } from "@/lib/types";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { TeamHeatmap } from "@/components/dashboard/team-heatmap";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { NeedsAttentionTable } from "@/components/dashboard/needs-attention-table";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { QuarterSelector } from "@/components/dashboard/quarter-selector";
import { Button } from "@/components/ui/button";
import { Maximize2, Minimize2, Download } from "lucide-react";
import { cn } from "@/lib/utils";

export function DashboardClient({ data }: { data: DashboardData }) {
  const [presentation, setPresentation] = useState(false);

  return (
    <div className={cn("space-y-6", presentation && "presentation-mode")}>
      {!presentation && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">داشبورد اجرایی</h1>
            <p className="text-sm text-slate-500">{data.quarter.title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <QuarterSelector quarters={data.quarters} currentId={data.quarter.id} />
            <a href={`/api/export/csv?quarterId=${data.quarter.id}`} download>
              <Button variant="secondary" size="md">
                <Download className="h-4 w-4" />
                خروجی CSV
              </Button>
            </a>
            <Button variant="secondary" size="md" onClick={() => setPresentation(true)}>
              <Maximize2 className="h-4 w-4" />
              حالت ارائه
            </Button>
          </div>
        </div>
      )}

      {presentation && (
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">{data.quarter.title}</h1>
          <Button variant="secondary" size="md" onClick={() => setPresentation(false)}>
            <Minimize2 className="h-4 w-4" />
            خروج از حالت ارائه
          </Button>
        </div>
      )}

      <KpiCards
        deptProgress={data.deptProgress}
        distribution={data.distribution}
        checkInsThisWeek={data.checkInsThisWeek}
        remainingDays={data.remainingDays}
        presentation={presentation}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TeamHeatmap teams={data.teams} />
        <TrendChart points={data.weeklyTrend} />
      </div>

      {!presentation && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <NeedsAttentionTable rows={data.needsAttention} />
          <ActivityFeed items={data.recentCheckIns} />
        </div>
      )}
    </div>
  );
}
