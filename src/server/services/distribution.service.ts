"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { audit } from "./audit.service";

export async function assignLeadsAction(leadIds: string[], staffId: string) {
  const admin = await requireRole("ADMIN");
  if (!leadIds.length) return { ok: false as const, error: "Select at least one lead." };
  const staff = await db.user.findUnique({ where: { id: staffId }, select: { id: true, isActive: true, role: true } });
  if (!staff || staff.role !== "STAFF" || !staff.isActive) return { ok: false as const, error: "Select an active staff member." };

  await db.$transaction(async (tx) => {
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

  // round-robin based on current active assignment counts for fairness
  const counts = await db.lead.groupBy({ by: ["currentAssigneeId"], where: { currentAssigneeId: { in: staff.map(s => s.id) }, status: { notIn: ["CLOSED", "CONVERTED"] } }, _count: { _all: true } });
  const countMap = new Map<string, number>(staff.map(s => [s.id, 0]));
  for (const c of counts) if (c.currentAssigneeId) countMap.set(c.currentAssigneeId, c._count._all);
  const ordered = [...staff].sort((a, b) => (countMap.get(a.id)! - countMap.get(b.id)!));

  const plan = new Map<string, string[]>();
  for (const s of ordered) plan.set(s.id, []);
  // assign each lead to staff with lowest current planned total
  const totals = new Map(ordered.map(s => [s.id, countMap.get(s.id)!]));
  for (const leadId of leadIds) {
    const target = ordered.reduce((min, s) => (totals.get(s.id)! < totals.get(min.id)! ? s : min), ordered[0]);
    plan.get(target.id)!.push(leadId);
    totals.set(target.id, totals.get(target.id)! + 1);
  }

  await db.$transaction(async (tx) => {
    await tx.leadAssignment.updateMany({ where: { leadId: { in: leadIds }, isActive: true }, data: { isActive: false, unassignedAt: new Date() } });
    for (const [staffId, ids] of plan.entries()) {
      if (!ids.length) continue;
      await tx.leadAssignment.createMany({ data: ids.map(leadId => ({ leadId, assignedToId: staffId, assignedById: admin.id, reason: "auto-distribute" })) });
      await tx.lead.updateMany({ where: { id: { in: ids } }, data: { currentAssigneeId: staffId, status: "ASSIGNED" } });
    }
    await audit(tx, { actorId: admin.id, action: "LEADS_AUTO_DISTRIBUTED", entityType: "Lead", entityId: leadIds[0], metadata: { count: leadIds.length, staffCount: staff.length, distribution: Object.fromEntries([...plan.entries()].map(([k,v]) => [k, v.length])) } });
  });
  revalidatePath("/admin/leads");
  revalidatePath("/admin/distribution");
  revalidatePath("/staff/dashboard");
  return { ok: true as const, count: leadIds.length, staffCount: staff.length };
}

export async function reassignUnworkedAction() {
  const admin = await requireRole("ADMIN");
  // unworked = assigned but no call logs
  const unworked = await db.lead.findMany({
    where: { status: "ASSIGNED", currentAssigneeId: { not: null }, callLogs: { none: {} } },
    select: { id: true },
  });
  if (!unworked.length) return { ok: false as const, error: "No unworked assigned leads found." };
  return autoDistributeAction(unworked.map(l => l.id));
}
