import { format, formatDistanceToNow } from "date-fns-jalali";
import { faIR } from "date-fns-jalali/locale";

/** Format a date as a full Jalali date, e.g. "۱۲ مهر ۱۴۰۵". */
export function toJalali(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "d MMMM yyyy", { locale: faIR });
}

/** Format a date as a short Jalali date, e.g. "۱۲/۰۷/۱۴۰۵". */
export function toJalaliShort(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "yyyy/MM/dd", { locale: faIR });
}

/** Format a date+time in Jalali, e.g. "۱۲ مهر ۱۴۰۵ - ۱۴:۳۰". */
export function toJalaliDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "d MMMM yyyy - HH:mm", { locale: faIR });
}

/** Relative time in Persian, e.g. "۳ روز پیش". */
export function toRelativeJalali(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: faIR });
}

/** Jalali week label for a given week index within a quarter, e.g. "هفته ۶ — ۱۲ تا ۱۸ مهر". */
export function jalaliWeekLabel(weekStart: Date, weekEnd: Date, weekNumber: number): string {
  const startDay = format(weekStart, "d", { locale: faIR });
  const endDay = format(weekEnd, "d", { locale: faIR });
  const endMonth = format(weekEnd, "MMMM", { locale: faIR });
  const startMonth = format(weekStart, "MMMM", { locale: faIR });
  const range =
    startMonth === endMonth
      ? `${startDay} تا ${endDay} ${endMonth}`
      : `${startDay} ${startMonth} تا ${endDay} ${endMonth}`;
  return `هفته ${toPersianDigits(weekNumber)} — ${range}`;
}

const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toPersianDigits(input: number | string): string {
  return String(input).replace(/[0-9]/g, (d) => persianDigits[Number(d)]);
}
