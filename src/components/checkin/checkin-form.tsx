"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toPersianDigits } from "@/lib/jalali";
import { METRIC_TYPE_LABELS_FA, CONFIDENCE_LEVELS, type Confidence } from "@/lib/constants";
import { CONFIDENCE_LABELS_FA } from "@/lib/progress";
import { CheckCircle2 } from "lucide-react";

interface CheckinRow {
  keyResultId: string;
  krTitle: string;
  objectiveTitle: string;
  metricType: "PERCENT" | "NUMBER" | "BOOLEAN";
  unit: string | null;
  previousValue: number;
  previousConfidence: Confidence | null;
  startValue: number;
  targetValue: number;
}

interface RowState {
  value: string;
  confidence: Confidence;
  note: string;
  blockers: string;
  error: string | null;
}

export function CheckinForm({ rows }: { rows: CheckinRow[] }) {
  const router = useRouter();
  const [state, setState] = useState<Record<string, RowState>>(() =>
    Object.fromEntries(
      rows.map((r) => [
        r.keyResultId,
        {
          value: String(r.metricType === "BOOLEAN" ? (r.previousValue > 0 ? 1 : 0) : r.previousValue),
          confidence: r.previousConfidence ?? "ON_TRACK",
          note: "",
          blockers: "",
          error: null,
        },
      ])
    )
  );
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  function updateRow(id: string, patch: Partial<RowState>) {
    setState((prev) => ({ ...prev, [id]: { ...prev[id], ...patch, error: null } }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setGlobalError(null);

    let hasError = false;
    const nextState = { ...state };
    const items = rows.map((row) => {
      const rowState = state[row.keyResultId];
      const numericValue = Number(rowState.value);
      if (numericValue < row.previousValue && rowState.note.trim().length === 0) {
        nextState[row.keyResultId] = { ...rowState, error: "هنگام کاهش مقدار، ثبت توضیح الزامی است." };
        hasError = true;
      }
      return {
        keyResultId: row.keyResultId,
        value: numericValue,
        confidence: rowState.confidence,
        note: rowState.note.trim() || null,
        blockers: rowState.blockers.trim() || null,
        previousValue: row.previousValue,
      };
    });

    if (hasError) {
      setState(nextState);
      setGlobalError("لطفاً موارد مشخص‌شده را تکمیل کنید.");
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/checkins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setGlobalError(data.error ?? "خطا در ثبت چک‌این.");
      return;
    }

    setSuccess(true);
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1400);
  }

  if (success) {
    return (
      <Card className="flex flex-col items-center gap-3 p-10 text-center animate-fade-in">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        <p className="text-lg font-semibold text-slate-900">چک‌این با موفقیت ثبت شد</p>
        <p className="text-sm text-slate-500">در حال انتقال به داشبورد...</p>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {rows.map((row) => {
        const rowState = state[row.keyResultId];
        return (
          <Card key={row.keyResultId} className="p-4">
            <div className="mb-3">
              <p className="text-sm font-semibold text-slate-800">{row.krTitle}</p>
              <p className="text-xs text-slate-400">
                {row.objectiveTitle} · {METRIC_TYPE_LABELS_FA[row.metricType]} · مقدار قبلی: {toPersianDigits(row.previousValue)}
                {row.unit ? ` ${row.unit}` : ""} · هدف: {toPersianDigits(row.targetValue)}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <Label>مقدار جدید</Label>
                {row.metricType === "BOOLEAN" ? (
                  <Select value={rowState.value} onChange={(e) => updateRow(row.keyResultId, { value: e.target.value })}>
                    <option value="0">انجام نشده</option>
                    <option value="1">انجام شد</option>
                  </Select>
                ) : (
                  <Input
                    type="number"
                    step="any"
                    value={rowState.value}
                    onChange={(e) => updateRow(row.keyResultId, { value: e.target.value })}
                    required
                  />
                )}
              </div>

              <div>
                <Label>وضعیت اطمینان</Label>
                <Select
                  value={rowState.confidence}
                  onChange={(e) => updateRow(row.keyResultId, { confidence: e.target.value as Confidence })}
                >
                  {CONFIDENCE_LEVELS.map((c) => (
                    <option key={c} value={c}>
                      {CONFIDENCE_LABELS_FA[c]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="sm:col-span-2">
                <Label>توضیح این هفته {Number(rowState.value) < row.previousValue && <span className="text-red-500">(الزامی)</span>}</Label>
                <Input
                  value={rowState.note}
                  onChange={(e) => updateRow(row.keyResultId, { note: e.target.value })}
                  placeholder="این هفته چه اتفاقی افتاد؟"
                />
              </div>

              <div className="sm:col-span-4">
                <Label>موانع (اختیاری)</Label>
                <Textarea
                  rows={2}
                  value={rowState.blockers}
                  onChange={(e) => updateRow(row.keyResultId, { blockers: e.target.value })}
                  placeholder="در صورت وجود مانع، توضیح دهید..."
                />
              </div>
            </div>

            {rowState.error && <p className="mt-2 text-xs text-red-600">{rowState.error}</p>}
          </Card>
        );
      })}

      {globalError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{globalError}</div>
      )}

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? "در حال ثبت..." : "ثبت نهایی چک‌این"}
        </Button>
      </div>
    </form>
  );
}
