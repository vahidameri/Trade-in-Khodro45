"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS_FA, ROLES, type Role } from "@/lib/constants";

interface Team {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  teamId: string | null;
  teamName: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
}

export function UsersTab({ users, teams }: { users: User[]; teams: Team[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("TEAM_LEAD");
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, username, password, role, teamId: role === "TEAM_LEAD" ? teamId : null }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "خطا در ایجاد کاربر.");
      return;
    }

    setName("");
    setUsername("");
    setPassword("");
    router.refresh();
  }

  async function toggleActive(user: User) {
    await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    router.refresh();
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);

    const res = await fetch(`/api/admin/users/${resetTarget}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: resetPassword }),
    });
    const data = await res.json();

    if (!res.ok) {
      setResetError(data.error ?? "خطا در بازنشانی رمز عبور.");
      return;
    }

    setResetTarget(null);
    setResetPassword("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>ایجاد کاربر جدید</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end">
            <div>
              <Label>نام و نام‌خانوادگی</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>نام کاربری</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" required />
            </div>
            <div>
              <Label>رمز عبور اولیه</Label>
              <Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" required />
            </div>
            <div>
              <Label>نقش</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS_FA[r]}
                  </option>
                ))}
              </Select>
            </div>
            {role === "TEAM_LEAD" ? (
              <div>
                <Label>تیم</Label>
                <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div />
            )}
            <div className="sm:col-span-5">
              <Button type="submit" disabled={submitting}>
                {submitting ? "در حال ایجاد..." : "ایجاد کاربر"}
              </Button>
            </div>
          </form>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>کاربران سیستم</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-right text-xs text-slate-400">
                <th className="px-5 py-2 font-medium">نام</th>
                <th className="px-5 py-2 font-medium">نام کاربری</th>
                <th className="px-5 py-2 font-medium">نقش</th>
                <th className="px-5 py-2 font-medium">تیم</th>
                <th className="px-5 py-2 font-medium">وضعیت</th>
                <th className="px-5 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2.5 font-medium text-slate-800">{user.name}</td>
                  <td className="px-5 py-2.5 text-slate-500" dir="ltr">
                    {user.username}
                  </td>
                  <td className="px-5 py-2.5 text-slate-600">{ROLE_LABELS_FA[user.role]}</td>
                  <td className="px-5 py-2.5 text-slate-600">{user.teamName ?? "—"}</td>
                  <td className="px-5 py-2.5">
                    {user.isActive ? <Badge className="bg-emerald-50 text-emerald-700">فعال</Badge> : <Badge className="bg-red-50 text-red-700">غیرفعال</Badge>}
                  </td>
                  <td className="flex items-center gap-2 px-5 py-2.5">
                    <Button size="sm" variant="secondary" onClick={() => setResetTarget(user.id)}>
                      بازنشانی رمز
                    </Button>
                    <Button size="sm" variant={user.isActive ? "danger" : "secondary"} onClick={() => toggleActive(user)}>
                      {user.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-sm p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-900">بازنشانی رمز عبور</h3>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <Label>رمز عبور جدید</Label>
                <Input type="text" dir="ltr" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required minLength={8} />
              </div>
              {resetError && <p className="text-sm text-red-600">{resetError}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setResetTarget(null)}>
                  انصراف
                </Button>
                <Button type="submit">ثبت</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
