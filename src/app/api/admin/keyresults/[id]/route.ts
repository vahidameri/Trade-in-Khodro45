import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";

const updateSchema = z.object({
  title: z.string().trim().min(1).optional(),
  metricType: z.enum(["PERCENT", "NUMBER", "BOOLEAN"]).optional(),
  startValue: z.number().finite().optional(),
  targetValue: z.number().finite().optional(),
  unit: z.string().trim().max(50).optional().nullable(),
  weight: z.number().positive().optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireRole("ADMIN");
    const body = updateSchema.parse(await req.json());
    const keyResult = await prisma.keyResult.update({ where: { id: params.id }, data: body });
    await writeAudit({ userId: admin.id, action: "KEYRESULT_UPDATE", entity: "KeyResult", entityId: params.id, payload: body });
    return NextResponse.json(keyResult);
  } catch (err) {
    return handleApiError(err);
  }
}
