"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { ROLE_LABELS_FA } from "@/lib/constants";
import { LayoutDashboard, ClipboardList, ShieldCheck, LogOut } from "lucide-react";

export function AppHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();

  if (!session?.user) return null;
  const user = session.user;

  const navItems = [
    { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard, show: true },
    { href: "/checkin", label: "ثبت چک‌این", icon: ClipboardList, show: user.role === "TEAM_LEAD" },
    { href: "/admin", label: "پنل مدیریت", icon: ShieldCheck, show: user.role === "ADMIN" },
  ].filter((i) => i.show);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              OKR
            </div>
            <span className="hidden text-sm font-bold text-slate-900 sm:inline">تکنولوژی و محصول</span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-left sm:block">
            <p className="text-sm font-medium text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-400">{ROLE_LABELS_FA[user.role]}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100 hover:text-red-600"
            title="خروج"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </div>
    </header>
  );
}
