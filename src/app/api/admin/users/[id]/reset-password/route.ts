import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { resetPasswordSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireRole("ADMIN");
    const body = resetPasswordSchema.parse(await req.json());

    const passwordHash = await bcrypt.hash(body.password, 10);
    await prisma.user.update({
      where: { id: params.id },
      data: { passwordHash, mustChangePassword: true },
    });

    await writeAudit({ userId: admin.id, action: "USER_RESET_PASSWORD", entity: "User", entityId: params.id, payload: {} });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
