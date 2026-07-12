import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";

const updateSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().max(4000).optional().nullable(),
  order: z.number().int().optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireRole("ADMIN");
    const body = updateSchema.parse(await req.json());
    const objective = await prisma.objective.update({ where: { id: params.id }, data: body });
    await writeAudit({ userId: admin.id, action: "OBJECTIVE_UPDATE", entity: "Objective", entityId: params.id, payload: body });
    return NextResponse.json(objective);
  } catch (err) {
    return handleApiError(err);
  }
}
