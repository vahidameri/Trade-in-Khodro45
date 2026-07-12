import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { objectiveSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    const body = objectiveSchema.parse(await req.json());

    const count = await prisma.objective.count({ where: { teamId: body.teamId, quarterId: body.quarterId } });
    const objective = await prisma.objective.create({
      data: { ...body, order: body.order ?? count },
    });

    await writeAudit({ userId: admin.id, action: "OBJECTIVE_CREATE", entity: "Objective", entityId: objective.id, payload: body });
    return NextResponse.json(objective, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
