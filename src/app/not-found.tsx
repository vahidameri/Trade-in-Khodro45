import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
      <p className="text-5xl font-bold text-slate-300">۴۰۴</p>
      <h1 className="text-lg font-semibold text-slate-800">صفحه مورد نظر یافت نشد</h1>
      <p className="max-w-sm text-sm text-slate-500">آدرسی که وارد کرده‌اید وجود ندارد یا جابه‌جا شده است.</p>
      <Link href="/dashboard" className="mt-2 text-sm font-medium text-indigo-600 hover:underline">
        بازگشت به داشبورد
      </Link>
    </div>
  );
}
