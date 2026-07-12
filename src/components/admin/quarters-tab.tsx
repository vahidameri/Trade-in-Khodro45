"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toJalali } from "@/lib/jalali";

interface Quarter {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export function QuartersTab({ quarters }: { quarters: Quarter[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/admin/quarters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, startDate, endDate, isActive }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "خطا در ایجاد فصل.");
      return;
    }

    setTitle("");
    setStartDate("");
    setEndDate("");
    setIsActive(false);
    router.refresh();
  }

  async function handleActivate(id: string) {
    await fetch(`/api/admin/quarters/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>ایجاد فصل جدید</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <div>
              <Label>عنوان فصل</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً پاییز ۱۴۰۵" required />
            </div>
            <div>
              <Label>تاریخ شروع</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
              {startDate && <p className="mt-1 text-xs text-slate-400">{toJalali(new Date(startDate))}</p>}
            </div>
            <div>
              <Label>تاریخ پایان</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
              {endDate && <p className="mt-1 text-xs text-slate-400">{toJalali(new Date(endDate))}</p>}
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 text-sm text-slate-600">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                فصل فعال
              </label>
              <Button type="submit" disabled={submitting}>
                {submitting ? "در حال ایجاد..." : "ایجاد فصل"}
              </Button>
            </div>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>فصل‌های موجود</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-right text-xs text-slate-400">
                <th className="px-5 py-2 font-medium">عنوان</th>
                <th className="px-5 py-2 font-medium">بازه زمانی</th>
                <th className="px-5 py-2 font-medium">وضعیت</th>
                <th className="px-5 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {quarters.map((q) => (
                <tr key={q.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2.5 font-medium text-slate-800">{q.title}</td>
                  <td className="px-5 py-2.5 text-slate-500">
                    {toJalali(q.startDate)} تا {toJalali(q.endDate)}
                  </td>
                  <td className="px-5 py-2.5">
                    {q.isActive ? <Badge className="bg-emerald-50 text-emerald-700">فعال</Badge> : <Badge>غیرفعال</Badge>}
                  </td>
                  <td className="px-5 py-2.5">
                    {!q.isActive && (
                      <Button size="sm" variant="secondary" onClick={() => handleActivate(q.id)}>
                        فعال‌سازی
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
