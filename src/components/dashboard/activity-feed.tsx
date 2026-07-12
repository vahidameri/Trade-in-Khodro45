"use client";

import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RecentCheckInDTO } from "@/lib/types";
import { toRelativeJalali, toPersianDigits } from "@/lib/jalali";
import { CONFIDENCE_LABELS_FA, STATUS_COLORS } from "@/lib/progress";

export function ActivityFeed({ items }: { items: RecentCheckInDTO[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>آخرین چک‌این‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState title="هنوز چک‌اینی ثبت نشده است" />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.confidence] }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-700">
                    <span className="font-medium">{item.userName}</span> برای{" "}
                    <Link href={`/team/${item.teamSlug}`} className="text-indigo-600 hover:underline">
                      {item.krTitle}
                    </Link>{" "}
                    چک‌این ثبت کرد
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                    <span style={{ color: item.teamColor }}>{item.teamName}</span>
                    <span>•</span>
                    <span>{CONFIDENCE_LABELS_FA[item.confidence]}</span>
                    <span>•</span>
                    <span>{toRelativeJalali(item.createdAt)}</span>
                  </div>
                  {item.note && <p className="mt-1 truncate text-xs text-slate-500">{item.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
