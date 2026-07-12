import { StatusBadge } from "@/components/ui/badge";
import { toJalaliShort, toPersianDigits } from "@/lib/jalali";
import { STATUS_COLORS, CONFIDENCE_LABELS_FA } from "@/lib/progress";
import { METRIC_TYPE_LABELS_FA as ML } from "@/lib/constants";
import type { EnrichedKR } from "@/lib/data";

type KRRowData = Omit<EnrichedKR, "lastCheckInAt"> & { lastCheckInAt: string | null };

export function KRRow({ kr }: { kr: KRRowData }) {
  const displayValue = kr.metricType === "BOOLEAN" ? (kr.currentValue > 0 ? "انجام شد" : "انجام نشده") : toPersianDigits(kr.currentValue);
  const targetValue = kr.metricType === "BOOLEAN" ? "" : ` / هدف: ${toPersianDigits(kr.targetValue)}${kr.unit ? ` ${kr.unit}` : ""}`;

  return (
    <div className="rounded-lg border border-slate-100 p-3">
      <div className="mb-1.5 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-800">{kr.title}</p>
          <p className="text-xs text-slate-400">
            {ML[kr.metricType]} · {displayValue}
            {targetValue}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {kr.stale && <StatusBadge status="STALE" />}
          <StatusBadge status={kr.computedStatus} />
          {kr.differsFromComputed && (
            <span
              className="rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-600 ring-1 ring-purple-200"
              title={`تیم اعلام کرده: ${kr.declaredConfidence ? CONFIDENCE_LABELS_FA[kr.declaredConfidence] : "-"}`}
            >
              اختلاف با محاسبه سیستم
            </span>
          )}
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${Math.min(100, kr.progress)}%`, backgroundColor: STATUS_COLORS[kr.computedStatus] }}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
        <span>{toPersianDigits(kr.progress.toFixed(0))}٪ پیشرفت</span>
        <span>{kr.lastCheckInAt ? `آخرین چک‌این: ${toJalaliShort(kr.lastCheckInAt)}` : "بدون چک‌این"}</span>
      </div>
    </div>
  );
}
