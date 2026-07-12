"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <p className="text-lg font-semibold text-slate-800">خطایی در بارگذاری این صفحه رخ داد</p>
      <p className="max-w-sm text-sm text-slate-500">لطفاً دوباره تلاش کنید. در صورت تکرار مشکل، با مدیر سیستم تماس بگیرید.</p>
      <Button onClick={() => reset()}>تلاش مجدد</Button>
    </div>
  );
}
