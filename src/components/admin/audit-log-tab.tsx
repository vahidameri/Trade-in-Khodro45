"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LoadingBlock, EmptyState } from "@/components/ui/empty-state";
import { toJalaliDateTime } from "@/lib/jalali";

interface AuditLogEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  payload: unknown;
  createdAt: string;
  userName: string;
}

const ACTION_LABELS: Record<string, string> = {
  SEED: "راه‌اندازی اولیه",
  CHECKIN_BATCH_CREATE: "ثبت چک‌این",
  COMMENT_CREATE: "ثبت کامنت",
  QUARTER_CREATE: "ایجاد فصل",
  QUARTER_UPDATE: "ویرایش فصل",
  TEAM_CREATE: "ایجاد تیم",
  TEAM_UPDATE: "ویرایش تیم",
  USER_CREATE: "ایجاد کاربر",
  USER_UPDATE: "ویرایش کاربر",
  USER_RESET_PASSWORD: "بازنشانی رمز عبور",
  CHANGE_PASSWORD: "تغییر رمز عبور",
  OBJECTIVE_CREATE: "ایجاد Objective",
  OBJECTIVE_UPDATE: "ویرایش Objective",
  KEYRESULT_CREATE: "ایجاد نتیجه کلیدی",
  KEYRESULT_UPDATE: "ویرایش نتیجه کلیدی",
};

export function AuditLogTab() {
  const [logs, setLogs] = useState<AuditLogEntry[] | null>(null);

  useEffect(() => {
    fetch("/api/admin/audit-log")
      .then((r) => r.json())
      .then(setLogs);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه تغییرات</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {!logs ? (
          <LoadingBlock />
        ) : logs.length === 0 ? (
          <div className="px-5 py-4">
            <EmptyState title="هیچ رویدادی ثبت نشده است" />
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-100 text-right text-xs text-slate-400">
                  <th className="px-5 py-2 font-medium">کاربر</th>
                  <th className="px-5 py-2 font-medium">عملیات</th>
                  <th className="px-5 py-2 font-medium">موجودیت</th>
                  <th className="px-5 py-2 font-medium">زمان</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-2.5 font-medium text-slate-700">{log.userName}</td>
                    <td className="px-5 py-2.5 text-slate-600">{ACTION_LABELS[log.action] ?? log.action}</td>
                    <td className="px-5 py-2.5 text-xs text-slate-400">{log.entity}</td>
                    <td className="px-5 py-2.5 text-xs text-slate-500">{toJalaliDateTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
