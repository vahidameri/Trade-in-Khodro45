import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError, ApiError } from "@/lib/rbac";
import { userUpdateSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireRole("ADMIN");
    const body = userUpdateSchema.parse(await req.json());

    if (body.role === "TEAM_LEAD" && body.teamId === undefined) {
      const existing = await prisma.user.findUnique({ where: { id: params.id } });
      if (!existing?.teamId) throw new ApiError(400, "برای نقش مسئول تیم، انتخاب تیم الزامی است.");
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.role !== undefined ? { role: body.role } : {}),
        ...(body.teamId !== undefined ? { teamId: body.role === "TEAM_LEAD" || body.teamId ? body.teamId : null } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });

    await writeAudit({ userId: admin.id, action: "USER_UPDATE", entity: "User", entityId: params.id, payload: body });
    return NextResponse.json({ id: user.id, name: user.name, isActive: user.isActive, role: user.role });
  } catch (err) {
    return handleApiError(err);
  }
}
