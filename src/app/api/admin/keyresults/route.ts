import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { keyResultSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    const body = keyResultSchema.parse(await req.json());

    const keyResult = await prisma.keyResult.create({
      data: { ...body, currentValue: body.startValue },
    });

    await writeAudit({ userId: admin.id, action: "KEYRESULT_CREATE", entity: "KeyResult", entityId: keyResult.id, payload: body });
    return NextResponse.json(keyResult, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
