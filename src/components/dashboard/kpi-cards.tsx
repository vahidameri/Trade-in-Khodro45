"use client";

import { Card } from "@/components/ui/card";
import { toPersianDigits } from "@/lib/jalali";
import { StatusDistributionDTO } from "@/lib/types";
import { TrendingUp, CalendarClock, ClipboardCheck, PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const DIST_COLORS: Record<keyof StatusDistributionDTO, string> = {
  ON_TRACK: "#16a34a",
  AT_RISK: "#d97706",
  OFF_TRACK: "#dc2626",
  NONE: "#9ca3af",
};

const DIST_LABELS: Record<keyof StatusDistributionDTO, string> = {
  ON_TRACK: "در مسیر",
  AT_RISK: "در معرض خطر",
  OFF_TRACK: "خارج از مسیر",
  NONE: "بدون چک‌این",
};

export function KpiCards({
  deptProgress,
  distribution,
  checkInsThisWeek,
  remainingDays,
  presentation,
}: {
  deptProgress: number;
  distribution: StatusDistributionDTO;
  checkInsThisWeek: number;
  remainingDays: number;
  presentation: boolean;
}) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0);
  const pieData = (Object.keys(distribution) as (keyof StatusDistributionDTO)[])
    .map((k) => ({ key: k, value: distribution[k] }))
    .filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-slate-500">پیشرفت کل دپارتمان</span>
          <TrendingUp className="h-4 w-4 text-indigo-500" />
        </div>
        <p className={presentation ? "text-4xl font-bold text-slate-900" : "text-3xl font-bold text-slate-900"}>
          {toPersianDigits(deptProgress.toFixed(1))}٪
        </p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, deptProgress)}%` }} />
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-slate-500">توزیع وضعیت KRها</span>
          <PieChartIcon className="h-4 w-4 text-indigo-500" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 shrink-0">
            {total > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="key" innerRadius={18} outerRadius={30} strokeWidth={1}>
                    {pieData.map((d) => (
                      <Cell key={d.key} fill={DIST_COLORS[d.key]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [toPersianDigits(value), DIST_LABELS[name as keyof StatusDistributionDTO]]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-100 text-xs text-slate-400">-</div>
            )}
          </div>
          <ul className="space-y-1 text-xs text-slate-600">
            {(Object.keys(distribution) as (keyof StatusDistributionDTO)[]).map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: DIST_COLORS[k] }} />
                {DIST_LABELS[k]}: {toPersianDigits(distribution[k])}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-slate-500">چک‌این‌های این هفته</span>
          <ClipboardCheck className="h-4 w-4 text-indigo-500" />
        </div>
        <p className={presentation ? "text-4xl font-bold text-slate-900" : "text-3xl font-bold text-slate-900"}>
          {toPersianDigits(checkInsThisWeek)}
        </p>
        <p className="mt-3 text-xs text-slate-400">در ۷ روز گذشته ثبت شده است</p>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-slate-500">روزهای باقی‌مانده فصل</span>
          <CalendarClock className="h-4 w-4 text-indigo-500" />
        </div>
        <p className={presentation ? "text-4xl font-bold text-slate-900" : "text-3xl font-bold text-slate-900"}>
          {toPersianDigits(remainingDays)}
        </p>
        <p className="mt-3 text-xs text-slate-400">روز تا پایان فصل جاری</p>
      </Card>
    </div>
  );
}
