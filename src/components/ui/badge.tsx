import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { ComputedStatus } from "@/lib/progress";

const STATUS_BADGE_CLASSES: Record<ComputedStatus | "STALE", string> = {
  ON_TRACK: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  AT_RISK: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  OFF_TRACK: "bg-red-50 text-red-700 ring-1 ring-red-200",
  STALE: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

const STATUS_LABELS: Record<ComputedStatus | "STALE", string> = {
  ON_TRACK: "در مسیر",
  AT_RISK: "در معرض خطر",
  OFF_TRACK: "خارج از مسیر",
  STALE: "کهنه",
};

export function StatusBadge({ status, className }: { status: ComputedStatus | "STALE"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", STATUS_BADGE_CLASSES[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700", className)} {...props} />;
}
