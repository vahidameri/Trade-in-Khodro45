"use client";

import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { NeedsAttentionRowDTO } from "@/lib/types";
import { toJalaliShort, toPersianDigits } from "@/lib/jalali";
import { AlertTriangle } from "lucide-react";

export function NeedsAttentionTable({ rows }: { rows: NeedsAttentionRowDTO[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>نیازمند توجه</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="px-5 py-4">
            <EmptyState
              icon={<AlertTriangle className="h-8 w-8" />}
              title="موردی برای پیگیری وجود ندارد"
              description="همه نتایج کلیدی در مسیر یا به‌روز هستند."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-right text-xs text-slate-400">
                  <th className="px-5 py-2 font-medium">نتیجه کلیدی</th>
                  <th className="px-5 py-2 font-medium">تیم</th>
                  <th className="px-5 py-2 font-medium">مسئول</th>
                  <th className="px-5 py-2 font-medium">وضعیت</th>
                  <th className="px-5 py-2 font-medium">آخرین چک‌این</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.krId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="max-w-[220px] px-5 py-2.5">
                      <Link href={`/team/${row.teamSlug}`} className="font-medium text-slate-800 hover:text-indigo-600">
                        {row.krTitle}
                      </Link>
                      <p className="truncate text-xs text-slate-400">{row.objectiveTitle}</p>
                    </td>
                    <td className="px-5 py-2.5 text-slate-600">{row.teamName}</td>
                    <td className="px-5 py-2.5 text-slate-600">{row.ownerName ?? "—"}</td>
                    <td className="px-5 py-2.5">
                      <StatusBadge status={row.reason} />
                    </td>
                    <td className="px-5 py-2.5 text-xs text-slate-500">
                      {row.lastCheckInAt ? toJalaliShort(row.lastCheckInAt) : "بدون چک‌این"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
