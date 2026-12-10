"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { audit } from "./audit.service";
import { planDistribution } from "@/lib/distribution";
import type { Prisma } from "@prisma/client";

export async function assignLeadsAction(leadIds: string[], staffId: string) {
  const admin = await requireRole("ADMIN");
  if (!leadIds.length) return { ok: false as const, error: "Select at least one lead." };
  const staff = await db.user.findUnique({ where: { id: staffId }, select: { id: true, isActive: true, role: true } });
  if (!staff || staff.role !== "STAFF" || !staff.isActive) return { ok: false as const, error: "Select an active staff member." };

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.leadAssignment.updateMany({ where: { leadId: { in: leadIds }, isActive: true }, data: { isActive: false, unassignedAt: new Date() } });
    await tx.leadAssignment.createMany({ data: leadIds.map((leadId) => ({ leadId, assignedToId: staff.id, assignedById: admin.id, reason: "manual" })) });
    await tx.lead.updateMany({ where: { id: { in: leadIds } }, data: { currentAssigneeId: staff.id, status: "ASSIGNED" } });
    await audit(tx, { actorId: admin.id, action: "LEADS_ASSIGNED_MANUAL", entityType: "Lead", entityId: leadIds[0], metadata: { count: leadIds.length, staffId } });
  });
  revalidatePath("/admin/leads");
  revalidatePath("/admin/distribution");
  return { ok: true as const, count: leadIds.length };
}

export async function autoDistributeAction(leadIds: string[]) {
  const admin = await requireRole("ADMIN");
  const staff = await db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true }, orderBy: { createdAt: "asc" } });
  if (!staff.length) return { ok: false as const, error: "No active staff found." };
  if (!leadIds.length) return { ok: false as const, error: "No leads selected." };

  const counts = await db.lead.groupBy({ by: ["currentAssigneeId"], where: { currentAssigneeId: { in: staff.map(s => s.id) }, status: { notIn: ["CLOSED", "CONVERTED"] } }, _count: { _all: true } });
  const countMap: Record<string, number> = {};
  for (const s of staff) countMap[s.id] = 0;
  for (const c of counts) if (c.currentAssigneeId) countMap[c.currentAssigneeId] = c._count._all;

  const plan = planDistribution(staff.map((s) => s.id), countMap, leadIds);

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.leadAssignment.updateMany({ where: { leadId: { in: leadIds }, isActive: true }, data: { isActive: false, unassignedAt: new Date() } });
    for (const [staffId, ids] of Object.entries(plan)) {
      if (!ids.length) continue;
      await tx.leadAssignment.createMany({ data: ids.map(leadId => ({ leadId, assignedToId: staffId, assignedById: admin.id, reason: "auto-distribute" })) });
      await tx.lead.updateMany({ where: { id: { in: ids } }, data: { currentAssigneeId: staffId, status: "ASSIGNED" } });
    }
    await audit(tx, { actorId: admin.id, action: "LEADS_AUTO_DISTRIBUTED", entityType: "Lead", entityId: leadIds[0], metadata: { count: leadIds.length, staffCount: staff.length, distribution: Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, v.length])) } });
  });
  revalidatePath("/admin/leads");
  revalidatePath("/admin/distribution");
  revalidatePath("/staff/dashboard");
  return { ok: true as const, count: leadIds.length, staffCount: staff.length };
}

export async function reassignUnworkedAction() {
  await requireRole("ADMIN");
  const unworked = await db.lead.findMany({
    where: { status: "ASSIGNED", currentAssigneeId: { not: null }, callLogs: { none: {} } },
    select: { id: true },
  });
  if (!unworked.length) return { ok: false as const, error: "No unworked assigned leads found." };
  return autoDistributeAction(unworked.map(l => l.id));
}

