import { prisma } from "@/lib/prisma";

export async function writeAudit(params: {
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  payload: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      payload: JSON.stringify(params.payload),
    },
  });
}
