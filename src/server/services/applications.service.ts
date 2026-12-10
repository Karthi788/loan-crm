"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth/guards";
import { audit } from "./audit.service";
import { canTransitionApplication } from "@/lib/transitions";
import { canAccessLead, canManageApplication } from "@/lib/permissions";
import type { ApplicationStatus, Prisma } from "@prisma/client";

export async function createApplicationAction(formData: FormData) {
  const user = await requireAuth();
  const leadId = String(formData.get("leadId") || "");
  const bankId = String(formData.get("bankId") || "");
  const schemeId = String(formData.get("schemeId") || "");
  const requestedAmount = Number(formData.get("requestedAmount") || 0);
  if (!leadId || !bankId || !schemeId || !requestedAmount) return { ok: false as const, error: "Missing required fields." };

  const lead = await db.lead.findUnique({ where: { id: leadId }, select: { id: true, currentAssigneeId: true } });
  if (!lead) return { ok: false as const, error: "Lead not found." };
  if (!canAccessLead(user, lead)) return { ok: false as const, error: "Forbidden." };

  const scheme = await db.loanScheme.findUnique({ where: { id: schemeId }, select: { id: true, bankId: true } });
  if (!scheme || scheme.bankId !== bankId) return { ok: false as const, error: "Invalid bank/scheme." };

  const assignedToId = lead.currentAssigneeId || (user.role === "ADMIN" ? user.id : user.id);
  const app = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    const created = await tx.loanApplication.create({
      data: { leadId, bankId, schemeId, assignedToId, status: "DOCUMENTS_PENDING", requestedAmount },
    });
    await tx.applicationStatusHistory.create({ data: { applicationId: created.id, fromStatus: null, toStatus: "DOCUMENTS_PENDING", changedById: user.id, note: "Application created" } });
    await audit(tx, { actorId: user.id, action: "APPLICATION_CREATED", entityType: "LoanApplication", entityId: created.id, after: { leadId, bankId, schemeId, requestedAmount } });
    if (lead.currentAssigneeId) {
      await tx.lead.update({ where: { id: leadId }, data: { status: "INTERESTED" } }).catch(() => {});
    }
    return created;
  });
  revalidatePath("/admin/applications"); revalidatePath("/staff/applications"); revalidatePath("/admin/dashboard");
  return { ok: true as const, id: app.id };
}

export async function transitionApplicationAction(applicationId: string, toStatus: ApplicationStatus, note?: string, extra?: { approvedAmount?: number; disbursedAmount?: number; rejectionReason?: string }) {
  const user = await requireAuth();
  const app = await db.loanApplication.findUnique({ where: { id: applicationId }, include: { scheme: true, documents: true } });
  if (!app) return { ok: false as const, error: "Application not found." };
  if (!canManageApplication(user, app)) return { ok: false as const, error: "Forbidden." };

  if (!canTransitionApplication(app.status, toStatus)) return { ok: false as const, error: `Invalid transition: ${app.status} -> ${toStatus}` };

  // enforce submission rule
  if (toStatus === "SUBMITTED_TO_BANK") {
    const required = app.scheme.requiredDocuments;
    const verifiedTypes = new Set(app.documents.filter(d => d.status === "VERIFIED").map(d => d.type));
    const missing = required.filter(t => !verifiedTypes.has(t));
    if (missing.length) return { ok: false as const, error: `Cannot submit. Missing verified documents: ${missing.join(", ")}` };
  }
  if (toStatus === "REJECTED" && !extra?.rejectionReason?.trim() && !note?.trim()) {
    return { ok: false as const, error: "Rejection reason is required." };
  }

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    const data: Prisma.LoanApplicationUpdateInput = { status: toStatus };
    if (toStatus === "SUBMITTED_TO_BANK") data.submittedAt = new Date();
    if (toStatus === "APPROVED") { data.approvedAt = new Date(); if (extra?.approvedAmount) data.approvedAmount = extra.approvedAmount; }
    if (toStatus === "DISBURSED") { data.disbursedAt = new Date(); if (extra?.disbursedAmount) data.disbursedAmount = extra.disbursedAmount; }
    if (toStatus === "CLOSED") data.closedAt = new Date();
    if (toStatus === "REJECTED") data.rejectionReason = extra?.rejectionReason || note || "Rejected";
    if (toStatus === "DOCUMENTS_PENDING") { data.rejectionReason = null; }

    await tx.loanApplication.update({ where: { id: applicationId }, data });
    await tx.applicationStatusHistory.create({
      data: { applicationId, fromStatus: app.status, toStatus, changedById: user.id, note: note || extra?.rejectionReason || null },
    });
    await audit(tx, { actorId: user.id, action: "APPLICATION_STATUS_CHANGED", entityType: "LoanApplication", entityId: applicationId, before: { status: app.status }, after: { status: toStatus }, metadata: extra || null });
    if (toStatus === "DISBURSED" || toStatus === "CLOSED") {
      await tx.lead.update({ where: { id: app.leadId }, data: { status: "CONVERTED" } }).catch(() => {});
    }
  });

  revalidatePath("/admin/applications"); revalidatePath("/staff/applications"); revalidatePath("/admin/dashboard");
  return { ok: true as const };
}

