"use client";

import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TeamDTO } from "@/lib/types";
import { STATUS_COLORS } from "@/lib/progress";
import { toPersianDigits } from "@/lib/jalali";

export function TeamHeatmap({ teams }: { teams: TeamDTO[] }) {
  const maxObjectives = Math.max(1, ...teams.map((t) => t.objectives.length));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Heatmap تیم‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        {teams.length === 0 ? (
          <EmptyState title="تیمی یافت نشد" />
        ) : (
          <div className="space-y-3 overflow-x-auto">
            {teams.map((team) => (
              <div key={team.id} className="flex items-center gap-3">
                <Link
                  href={`/team/${team.slug}`}
                  className="flex w-28 shrink-0 items-center gap-2 text-sm font-medium text-slate-700 hover:text-indigo-600"
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: team.color }} />
                  <span className="truncate">{team.name}</span>
                </Link>
                <div className="grid flex-1 grid-flow-col gap-1.5" style={{ gridTemplateColumns: `repeat(${maxObjectives}, minmax(60px, 1fr))` }}>
                  {team.objectives.map((obj) => (
                    <Link
                      key={obj.id}
                      href={`/team/${team.slug}`}
                      title={`${obj.title} — ${toPersianDigits(obj.progress.toFixed(0))}٪`}
                      className="group flex h-11 flex-col items-center justify-center rounded-lg text-xs font-medium text-white transition-transform hover:scale-[1.03]"
                      style={{ backgroundColor: STATUS_COLORS[obj.status] }}
                    >
                      <span>{toPersianDigits(obj.progress.toFixed(0))}٪</span>
                    </Link>
                  ))}
                  {Array.from({ length: maxObjectives - team.objectives.length }).map((_, i) => (
                    <div key={i} className="h-11 rounded-lg border border-dashed border-slate-200" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
