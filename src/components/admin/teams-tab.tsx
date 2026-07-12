"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

interface Team {
  id: string;
  name: string;
  slug: string;
  color: string;
}

export function TeamsTab({ teams }: { teams: Team[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/admin/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug, color }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "خطا در ایجاد تیم.");
      return;
    }

    setName("");
    setSlug("");
    setColor("#6366f1");
    router.refresh();
  }

  async function updateColor(id: string, newColor: string) {
    await fetch(`/api/admin/teams/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ color: newColor }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>ایجاد تیم جدید</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <div>
              <Label>نام تیم</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>شناسه (slug)</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="مثلاً new-team" required dir="ltr" />
            </div>
            <div>
              <Label>رنگ</Label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300"
              />
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? "در حال ایجاد..." : "ایجاد تیم"}
            </Button>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>تیم‌های موجود</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-right text-xs text-slate-400">
                <th className="px-5 py-2 font-medium">نام</th>
                <th className="px-5 py-2 font-medium">شناسه</th>
                <th className="px-5 py-2 font-medium">رنگ</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => (
                <tr key={team.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2.5 font-medium text-slate-800">{team.name}</td>
                  <td className="px-5 py-2.5 text-slate-500" dir="ltr">
                    {team.slug}
                  </td>
                  <td className="px-5 py-2.5">
                    <input type="color" defaultValue={team.color} onChange={(e) => updateColor(team.id, e.target.value)} className="h-7 w-12 rounded border border-slate-300" />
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
