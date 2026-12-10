"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { audit } from "./audit.service";

export async function upsertTargetAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const userId = String(formData.get("userId") || "");
  const date = String(formData.get("date") || "");
  const targetCount = Number(formData.get("targetCount") || 100);
  if (!userId || !date) return { ok: false as const, error: "User and date are required." };
  if (targetCount < 0 || targetCount > 500) return { ok: false as const, error: "Target must be 0-500." };
  const dateOnly = new Date(`${date}T00:00:00.000Z`);
  await db.dailyTarget.upsert({
    where: { userId_date: { userId, date: dateOnly } },
    update: { targetCount },
    create: { userId, date: dateOnly, targetCount },
  });
  await audit(db, { actorId: admin.id, action: "TARGET_UPSERTED", entityType: "DailyTarget", entityId: userId, metadata: { date, targetCount } });
  revalidatePath("/admin/targets");
  revalidatePath("/mobile/admin/targets");
  return { ok: true as const };
}

export async function bulkUpsertTargetsAction(userIds: string[], date: string, targetCount: number) {
  const admin = await requireRole("ADMIN");
  if (!userIds.length) return { ok: false as const, error: "No staff selected." };
  if (!date) return { ok: false as const, error: "Date is required." };
  if (!Number.isFinite(targetCount) || targetCount < 0 || targetCount > 500) {
    return { ok: false as const, error: "Target must be 0-500." };
  }
  const dateOnly = new Date(`${date}T00:00:00.000Z`);
  await db.$transaction(async (tx) => {
    for (const userId of userIds) {
      await tx.dailyTarget.upsert({
        where: { userId_date: { userId, date: dateOnly } },
        update: { targetCount },
        create: { userId, date: dateOnly, targetCount },
      });
    }
  });
  await audit(db, { actorId: admin.id, action: "TARGET_BULK_UPSERTED", entityType: "DailyTarget", entityId: date, metadata: { date, targetCount, count: userIds.length } });
  revalidatePath("/admin/targets");
  revalidatePath("/mobile/admin/targets");
  return { ok: true as const, count: userIds.length };
}
