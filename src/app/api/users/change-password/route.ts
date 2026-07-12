import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireUser, handleApiError } from "@/lib/rbac";
import { changePasswordSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const authedUser = await requireUser();
    const body = changePasswordSchema.parse(await req.json());

    const user = await prisma.user.findUnique({ where: { id: authedUser.id } });
    if (!user) throw new Error("کاربر یافت نشد.");

    const isValid = await bcrypt.compare(body.currentPassword, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: "رمز عبور فعلی نادرست است." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false },
    });

    await writeAudit({
      userId: user.id,
      action: "CHANGE_PASSWORD",
      entity: "User",
      entityId: user.id,
      payload: {},
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
