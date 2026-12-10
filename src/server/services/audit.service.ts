import { db } from "@/server/db";
import type { Prisma } from "@prisma/client";

export async function audit(tx: Prisma.TransactionClient | typeof db, params: {
  actorId?: string | null; action: string; entityType: string; entityId: string; before?: unknown; after?: unknown; metadata?: unknown;
}) {
  await (tx as Prisma.TransactionClient).auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      before: (params.before as Prisma.InputJsonValue) ?? undefined,
      after: (params.after as Prisma.InputJsonValue) ?? undefined,
      metadata: (params.metadata as Prisma.InputJsonValue) ?? undefined,
    },
  });
}

