import { NextRequest, NextResponse } from "next/server";
import { requireUser, handleApiError } from "@/lib/rbac";
import { resolveQuarter, getTeamsWithProgress } from "@/lib/data";
import { STATUS_LABELS_FA } from "@/lib/progress";
import { toJalaliShort } from "@/lib/jalali";

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const quarterId = req.nextUrl.searchParams.get("quarterId") ?? undefined;
    const quarter = await resolveQuarter(quarterId);
    if (!quarter) {
      return NextResponse.json({ error: "فصلی یافت نشد." }, { status: 404 });
    }

    const { teams } = await getTeamsWithProgress(quarter.id, quarter);

    const header = [
      "تیم",
      "هدف",
      "نتیجه کلیدی",
      "نوع سنجه",
      "مقدار شروع",
      "مقدار جاری",
      "مقدار هدف",
      "پیشرفت (%)",
      "وضعیت اعلامی",
      "وضعیت محاسباتی",
      "آخرین چک‌این",
      "کهنه",
    ];

    const rows: string[] = [header.join(",")];

    for (const team of teams) {
      for (const obj of team.objectives) {
        for (const kr of obj.keyResults) {
          rows.push(
            [
              team.name,
              obj.title,
              kr.title,
              kr.metricType,
              String(kr.startValue),
              String(kr.currentValue),
              String(kr.targetValue),
              kr.progress.toFixed(1),
              kr.declaredConfidence ? STATUS_LABELS_FA[kr.declaredConfidence] : "بدون چک‌این",
              STATUS_LABELS_FA[kr.computedStatus],
              kr.lastCheckInAt ? toJalaliShort(kr.lastCheckInAt) : "-",
              kr.stale ? "بله" : "خیر",
            ]
              .map((v) => csvEscape(String(v)))
              .join(",")
          );
        }
      }
    }

    const csv = "﻿" + rows.join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="okr-status-${quarter.id}.csv"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
