import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError, ApiError } from "@/lib/rbac";
import { teamSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole("ADMIN", "EXECUTIVE", "TEAM_LEAD");
    const teams = await prisma.team.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(teams);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN");
    const body = teamSchema.parse(await req.json());

    const existing = await prisma.team.findUnique({ where: { slug: body.slug } });
    if (existing) throw new ApiError(409, "شناسه تیم تکراری است.");

    const team = await prisma.team.create({ data: body });
    await writeAudit({ userId: user.id, action: "TEAM_CREATE", entity: "Team", entityId: team.id, payload: body });
    return NextResponse.json(team, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
