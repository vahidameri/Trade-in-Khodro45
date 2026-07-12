import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, requireTeamWriteAccess, handleApiError, ApiError } from "@/lib/rbac";
import { checkInBatchSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = checkInBatchSchema.parse(await req.json());

    const keyResultIds = body.items.map((i) => i.keyResultId);
    const keyResults = await prisma.keyResult.findMany({
      where: { id: { in: keyResultIds } },
      include: { objective: { include: { team: true } } },
    });

    if (keyResults.length !== keyResultIds.length) {
      throw new ApiError(400, "برخی از نتایج کلیدی ارسالی یافت نشدند.");
    }

    // Every KR in the batch must belong to the same team, and the caller must
    // have write access to that team (TEAM_LEAD-of-own-team, or ADMIN).
    const teamIds = new Set(keyResults.map((kr) => kr.objective.teamId));
    if (teamIds.size > 1) {
      throw new ApiError(400, "همه نتایج کلیدی باید متعلق به یک تیم باشند.");
    }
    const [teamId] = teamIds;
    await requireTeamWriteAccess(teamId);

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of body.items) {
        const checkIn = await tx.checkIn.create({
          data: {
            keyResultId: item.keyResultId,
            userId: user.id,
            value: item.value,
            confidence: item.confidence,
            note: item.note ?? null,
            blockers: item.blockers ?? null,
          },
        });
        await tx.keyResult.update({
          where: { id: item.keyResultId },
          data: { currentValue: item.value },
        });
        results.push(checkIn);
      }
      return results;
    });

    await writeAudit({
      userId: user.id,
      action: "CHECKIN_BATCH_CREATE",
      entity: "KeyResult",
      entityId: teamId,
      payload: { count: created.length, keyResultIds },
    });

    return NextResponse.json({ ok: true, count: created.length });
  } catch (err) {
    return handleApiError(err);
  }
}
