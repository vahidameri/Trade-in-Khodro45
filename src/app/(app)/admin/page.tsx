import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAllTeams, getQuarterList } from "@/lib/data";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ShieldAlert } from "lucide-react";

export default async function AdminPage() {
  const session = await getSession();

  if (!session?.user || session.user.role !== "ADMIN") {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-10 w-10" />}
        title="دسترسی غیرمجاز"
        description="پنل مدیریت فقط برای کاربران با نقش راهبر (Admin) در دسترس است."
      />
    );
  }

  const [teams, quarters, users] = await Promise.all([
    getAllTeams(),
    getQuarterList(),
    prisma.user.findMany({ orderBy: { createdAt: "asc" }, include: { team: true } }),
  ]);

  return (
    <AdminTabs
      teams={teams.map((t) => ({ id: t.id, name: t.name, slug: t.slug, color: t.color }))}
      quarters={quarters.map((q) => ({
        id: q.id,
        title: q.title,
        startDate: q.startDate.toISOString(),
        endDate: q.endDate.toISOString(),
        isActive: q.isActive,
      }))}
      users={users.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        role: u.role as "ADMIN" | "EXECUTIVE" | "TEAM_LEAD",
        teamId: u.teamId,
        teamName: u.team?.name ?? null,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword,
      }))}
    />
  );
}
