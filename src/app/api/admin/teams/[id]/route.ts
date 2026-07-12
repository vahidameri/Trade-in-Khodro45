import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { teamSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole("ADMIN");
    const body = teamSchema.partial().parse(await req.json());
    const team = await prisma.team.update({ where: { id: params.id }, data: body });
    await writeAudit({ userId: user.id, action: "TEAM_UPDATE", entity: "Team", entityId: params.id, payload: body });
    return NextResponse.json(team);
  } catch (err) {
    return handleApiError(err);
  }
}
