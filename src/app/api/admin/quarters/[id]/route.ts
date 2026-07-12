import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { quarterSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole("ADMIN");
    const body = quarterSchema.partial().parse(await req.json());

    const quarter = await prisma.$transaction(async (tx) => {
      if (body.isActive) {
        await tx.quarter.updateMany({ where: { isActive: true, id: { not: params.id } }, data: { isActive: false } });
      }
      return tx.quarter.update({ where: { id: params.id }, data: body });
    });

    await writeAudit({ userId: user.id, action: "QUARTER_UPDATE", entity: "Quarter", entityId: params.id, payload: body });
    return NextResponse.json(quarter);
  } catch (err) {
    return handleApiError(err);
  }
}
