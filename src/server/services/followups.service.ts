"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth/guards";
import { audit } from "./audit.service";

export async function completeFollowUpAction(id: string) {
  const user = await requireAuth();
  const fu = await db.followUp.findUnique({ where: { id }, select: { id: true, userId: true, status: true } });
  if (!fu) return { ok: false as const, error: "Follow-up not found." };
  if (user.role !== "ADMIN" && fu.userId !== user.id) return { ok: false as const, error: "Forbidden." };
  if (fu.status !== "PENDING") return { ok: false as const, error: "Follow-up is not pending." };
  await db.followUp.update({ where: { id }, data: { status: "DONE", completedAt: new Date() } });
  await audit(db, { actorId: user.id, action: "FOLLOWUP_COMPLETED", entityType: "FollowUp", entityId: id });
  revalidatePath("/admin/follow-ups"); revalidatePath("/staff/follow-ups"); revalidatePath("/staff/dashboard"); revalidatePath("/mobile/admin/follow-ups");
  return { ok: true as const };
}
