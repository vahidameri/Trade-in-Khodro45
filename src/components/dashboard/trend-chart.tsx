"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { WeeklyTrendPointDTO } from "@/lib/types";
import { jalaliWeekLabel, toPersianDigits } from "@/lib/jalali";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export function TrendChart({ points, title = "روند پیشرفت دپارتمان" }: { points: WeeklyTrendPointDTO[]; title?: string }) {
  if (points.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState title="هنوز چک‌اینی ثبت نشده است" description="پس از ثبت اولین چک‌این هفتگی، نمودار روند نمایش داده می‌شود." />
        </CardContent>
      </Card>
    );
  }

  const data = points.map((p) => ({
    label: `هفته ${toPersianDigits(p.weekNumber)}`,
    fullLabel: jalaliWeekLabel(new Date(p.weekStart), new Date(p.weekEnd), p.weekNumber),
    actual: Math.round(p.actual * 10) / 10,
    ideal: Math.round(p.ideal * 10) / 10,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(_: any, payload: any) => payload?.[0]?.payload?.fullLabel ?? ""}
                formatter={((value: number, name: string) => [
                  `${toPersianDigits(value)}٪`,
                  name === "actual" ? "پیشرفت واقعی" : "خط ایده‌آل",
                ]) as any}
                contentStyle={{ direction: "rtl", fontFamily: "Vazirmatn", fontSize: 12 }}
              />
              <Legend
                formatter={((value: string) => (value === "actual" ? "پیشرفت واقعی" : "خط ایده‌آل")) as any}
                wrapperStyle={{ fontFamily: "Vazirmatn", fontSize: 12, direction: "rtl" }}
              />
              <Line type="monotone" dataKey="ideal" stroke="#94a3b8" strokeDasharray="5 5" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="actual" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
