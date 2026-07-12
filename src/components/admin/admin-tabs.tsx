"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { QuartersTab } from "@/components/admin/quarters-tab";
import { TeamsTab } from "@/components/admin/teams-tab";
import { UsersTab } from "@/components/admin/users-tab";
import { OkrTab } from "@/components/admin/okr-tab";
import { AuditLogTab } from "@/components/admin/audit-log-tab";

interface AdminTabsProps {
  teams: { id: string; name: string; slug: string; color: string }[];
  quarters: { id: string; title: string; startDate: string; endDate: string; isActive: boolean }[];
  users: {
    id: string;
    name: string;
    username: string;
    role: "ADMIN" | "EXECUTIVE" | "TEAM_LEAD";
    teamId: string | null;
    teamName: string | null;
    isActive: boolean;
    mustChangePassword: boolean;
  }[];
}

const TABS = [
  { key: "quarters", label: "فصل‌ها" },
  { key: "teams", label: "تیم‌ها" },
  { key: "users", label: "کاربران" },
  { key: "okr", label: "OKRها" },
  { key: "audit", label: "تاریخچه تغییرات" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function AdminTabs({ teams, quarters, users }: AdminTabsProps) {
  const [tab, setTab] = useState<TabKey>("quarters");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">پنل مدیریت</h1>
        <p className="text-sm text-slate-500">مدیریت فصل‌ها، تیم‌ها، کاربران، ساختار OKR و تاریخچه تغییرات</p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              tab === t.key ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "quarters" && <QuartersTab quarters={quarters} />}
      {tab === "teams" && <TeamsTab teams={teams} />}
      {tab === "users" && <UsersTab users={users} teams={teams} />}
      {tab === "okr" && <OkrTab teams={teams} quarters={quarters} />}
      {tab === "audit" && <AuditLogTab />}
    </div>
  );
}
