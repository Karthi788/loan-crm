"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth/guards";
import { audit } from "./audit.service";
import { canTransitionLead } from "@/lib/transitions";
import { canAccessLead } from "@/lib/permissions";
import type { CallOutcome, LeadStatus, Prisma } from "@prisma/client";
import { istDayRange } from "@/lib/time";

const schema = z.object({
  leadId: z.string().min(1),
  outcome: z.enum(["CONNECTED","NO_ANSWER","BUSY","SWITCHED_OFF","WRONG_NUMBER","CALLBACK"]),
  remarks: z.string().optional().default(""),
  followUpDate: z.string().optional().default(""), // yyyy-mm-dd or datetime-local
  nextStatus: z.string().optional().default(""),
});

export async function logCallAction(input: z.input<typeof schema>) {
  const user = await requireAuth();
  const data = schema.parse(input);

  const lead = await db.lead.findUnique({ where: { id: data.leadId }, select: { id: true, status: true, currentAssigneeId: true, name: true } });
  if (!lead) return { ok: false as const, error: "Lead not found." };
  if (!canAccessLead(user, lead)) return { ok: false as const, error: "Forbidden." };

  const now = new Date();
  let followUpAt: Date | null = null;
  if (data.followUpDate) {
    const d = new Date(data.followUpDate);
    if (!isNaN(d.getTime())) followUpAt = d;
  }
  // default followup for CALLBACK to tomorrow 10:00 IST-ish if none provided
  if (!followUpAt && data.outcome === "CALLBACK") {
    followUpAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  }

  // determine status transition
  let newStatus: LeadStatus | null = null;
  const requested = data.nextStatus as LeadStatus | "";
  if (requested && ["CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"].includes(requested)) {
    if (canTransitionLead(lead.status, requested)) newStatus = requested;
  }
  if (!newStatus) {
    if ((lead.status === "NEW" || lead.status === "ASSIGNED") && canTransitionLead(lead.status, "CONTACTED")) newStatus = "CONTACTED";
    else if (data.outcome === "CALLBACK" && canTransitionLead(lead.status, "FOLLOW_UP")) newStatus = "FOLLOW_UP";
    else if (lead.status === "FOLLOW_UP" && data.outcome === "CONNECTED" && canTransitionLead(lead.status, "CONTACTED")) newStatus = "CONTACTED";
  }

  const result = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.callLog.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        outcome: data.outcome as CallOutcome,
        remarks: data.remarks || null,
        followUpDate: followUpAt,
        calledAt: now,
      },
    });

    if (followUpAt) {
      await tx.followUp.create({
        data: {
          leadId: lead.id,
          userId: user.id,
          dueAt: followUpAt,
          note: data.remarks || `Follow up (${data.outcome})`,
          status: "PENDING",
        },
      });
    }

    if (newStatus && newStatus !== lead.status) {
      await tx.lead.update({ where: { id: lead.id }, data: { status: newStatus } });
      await audit(tx, { actorId: user.id, action: "LEAD_STATUS_CHANGED", entityType: "Lead", entityId: lead.id, before: { status: lead.status }, after: { status: newStatus }, metadata: { outcome: data.outcome } });
    }

    await audit(tx, { actorId: user.id, action: "CALL_LOGGED", entityType: "Lead", entityId: lead.id, metadata: { outcome: data.outcome, followUpAt } });

    // find next lead for staff
    let nextLeadId: string | null = null;
    if (user.role === "STAFF") {
      const next = await tx.lead.findFirst({
        where: { currentAssigneeId: user.id, status: { in: ["ASSIGNED","CONTACTED","FOLLOW_UP","INTERESTED","NEW"] }, id: { not: lead.id } },
        orderBy: [{ status: "asc" }, { updatedAt: "asc" }],
        select: { id: true },
      });
      nextLeadId = next?.id ?? null;
    }

    // today's count
    const { start, end } = istDayRange(new Date());
    const todayCount = await tx.callLog.count({ where: { userId: user.id, calledAt: { gte: start, lte: end } } });
    return { nextLeadId, todayCount, newStatus: newStatus ?? lead.status };
  });

  revalidatePath("/staff/dashboard");
  revalidatePath("/staff/leads");
  revalidatePath("/staff/follow-ups");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/leads");
  revalidatePath("/admin/customers");
  return { ok: true as const, ...result };
}

export async function getMyTodayStats(userId: string) {
  const { start, end } = istDayRange(new Date());
  const [callsToday, target] = await Promise.all([
    db.callLog.count({ where: { userId, calledAt: { gte: start, lte: end } } }),
    db.dailyTarget.findFirst({ where: { userId, date: { gte: new Date(istDayRange().key + "T00:00:00.000Z"), lte: new Date(istDayRange().key + "T23:59:59.999Z") } } }).catch(() => null),
  ]);
  // fallback: find by date-only match using string key stored as Date
  const targetRow = target ?? await db.dailyTarget.findFirst({ where: { userId } , orderBy: { date: "desc" } });
  return { callsToday, targetCount: targetRow?.targetCount ?? 100 };
}
