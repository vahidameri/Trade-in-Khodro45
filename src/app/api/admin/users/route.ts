import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError, ApiError } from "@/lib/rbac";
import { userCreateSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole("ADMIN");
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      include: { team: true },
    });
    return NextResponse.json(
      users.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        role: u.role,
        teamId: u.teamId,
        teamName: u.team?.name ?? null,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword,
        createdAt: u.createdAt,
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    const body = userCreateSchema.parse(await req.json());

    if (body.role === "TEAM_LEAD" && !body.teamId) {
      throw new ApiError(400, "برای نقش مسئول تیم، انتخاب تیم الزامی است.");
    }

    const existing = await prisma.user.findUnique({ where: { username: body.username } });
    if (existing) throw new ApiError(409, "این نام کاربری قبلاً استفاده شده است.");

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        username: body.username,
        passwordHash,
        role: body.role,
        teamId: body.role === "TEAM_LEAD" ? body.teamId : null,
        mustChangePassword: true,
      },
    });

    await writeAudit({
      userId: admin.id,
      action: "USER_CREATE",
      entity: "User",
      entityId: user.id,
      payload: { username: user.username, role: user.role },
    });

    return NextResponse.json({ id: user.id, name: user.name, username: user.username, role: user.role }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
