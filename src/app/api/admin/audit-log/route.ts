import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";

export async function GET() {
  try {
    await requireRole("ADMIN");
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: true },
    });
    return NextResponse.json(
      logs.map((l) => ({
        id: l.id,
        action: l.action,
        entity: l.entity,
        entityId: l.entityId,
        payload: JSON.parse(l.payload),
        createdAt: l.createdAt,
        userName: l.user.name,
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}
