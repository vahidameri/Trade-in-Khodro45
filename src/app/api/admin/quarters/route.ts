import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { quarterSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole("ADMIN", "EXECUTIVE", "TEAM_LEAD");
    const quarters = await prisma.quarter.findMany({ orderBy: { startDate: "desc" } });
    return NextResponse.json(quarters);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN");
    const body = quarterSchema.parse(await req.json());

    const quarter = await prisma.$transaction(async (tx) => {
      if (body.isActive) {
        await tx.quarter.updateMany({ where: { isActive: true }, data: { isActive: false } });
      }
      return tx.quarter.create({ data: body });
    });

    await writeAudit({ userId: user.id, action: "QUARTER_CREATE", entity: "Quarter", entityId: quarter.id, payload: body });
    return NextResponse.json(quarter, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
