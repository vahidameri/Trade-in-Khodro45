import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/rbac";
import { commentSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

// Per the RBAC spec: Admin has full CRUD, Executive can comment. Team leads have
// read-only dashboards and do not post comments.
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("ADMIN", "EXECUTIVE");
    const body = commentSchema.parse(await req.json());

    const objective = await prisma.objective.findUnique({ where: { id: body.objectiveId } });
    if (!objective) {
      return NextResponse.json({ error: "هدف مورد نظر یافت نشد." }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: { objectiveId: body.objectiveId, userId: user.id, body: body.body },
      include: { user: true },
    });

    await writeAudit({
      userId: user.id,
      action: "COMMENT_CREATE",
      entity: "Objective",
      entityId: body.objectiveId,
      payload: { commentId: comment.id },
    });

    return NextResponse.json({
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt,
      userName: comment.user.name,
      userRole: comment.user.role,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
