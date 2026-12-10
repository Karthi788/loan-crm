 "use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireAuth, requireRole } from "@/server/auth/guards";
import { audit } from "./audit.service";
import { getSupabaseAdmin, getBucket } from "@/server/storage/supabase";
import { canTransitionDocument } from "@/lib/transitions";
import { canAccessLead, canManageApplication, canViewDocument } from "@/lib/permissions";
import { MAX_UPLOAD_BYTES, ALLOWED_DOC_MIME } from "@/lib/constants";
import type { DocumentType, Prisma } from "@prisma/client";

export async function uploadDocumentAction(formData: FormData) {
  const user = await requireAuth();
  const leadId = String(formData.get("leadId") || "");
  const applicationId = String(formData.get("applicationId") || "") || null;
  const type = String(formData.get("type") || "") as DocumentType;
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "File is required." };
  if (!leadId) return { ok: false as const, error: "Lead is required." };
  if (!ALLOWED_DOC_MIME.has(file.type)) return { ok: false as const, error: "Only PDF/JPG/PNG allowed." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false as const, error: "Max file size is 4 MB." };

  const lead = await db.lead.findUnique({ where: { id: leadId }, select: { id: true, currentAssigneeId: true } });
  if (!lead) return { ok: false as const, error: "Lead not found." };
  if (!canAccessLead(user, lead)) return { ok: false as const, error: "Forbidden." };

  if (applicationId) {
    const app = await db.loanApplication.findUnique({ where: { id: applicationId }, select: { id: true, assignedToId: true, leadId: true } });
    if (!app || app.leadId !== leadId) return { ok: false as const, error: "Application not found for this lead." };
    if (!canManageApplication(user, app)) return { ok: false as const, error: "Forbidden." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${leadId}/${Date.now()}-${safeName}`;

  // If supabase not configured, store a local placeholder key by rejecting in prod-like use; but allow dev fallback? better error clearly.
  const supabase = getSupabaseAdmin();
  const bucket = getBucket();
  const { error: upErr } = await supabase.storage.from(bucket).upload(key, bytes, { contentType: file.type, upsert: false });
  if (upErr) return { ok: false as const, error: `Upload failed: ${upErr.message}` };

  const doc = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    // if there is an existing rejected doc for same app+type, mark flow via new row; keep history simple
    const created = await tx.document.create({
      data: { leadId, applicationId, uploadedById: user.id, type, fileName: file.name, storageKey: key, mimeType: file.type, sizeBytes: file.size, status: "UPLOADED" },
    });
    await audit(tx, { actorId: user.id, action: "DOCUMENT_UPLOADED", entityType: "Document", entityId: created.id, after: { type, leadId, applicationId, fileName: file.name } });
    return created;
  });

  revalidatePath("/staff/documents"); revalidatePath("/admin/documents"); revalidatePath("/admin/applications"); revalidatePath("/staff/applications");
  return { ok: true as const, documentId: doc.id };
}

export async function verifyDocumentAction(documentId: string) {
  const admin = await requireRole("ADMIN");
  const doc = await db.document.findUnique({ where: { id: documentId } });
  if (!doc) return { ok: false as const, error: "Document not found." };
  if (!canTransitionDocument(doc.status, "VERIFIED")) return { ok: false as const, error: `Cannot verify document from ${doc.status}.` };
  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.document.update({ where: { id: documentId }, data: { status: "VERIFIED", verifiedById: admin.id, verifiedAt: new Date(), rejectionReason: null } });
    await audit(tx, { actorId: admin.id, action: "DOCUMENT_VERIFIED", entityType: "Document", entityId: documentId, before: { status: doc.status }, after: { status: "VERIFIED" } });
  });
  revalidatePath("/admin/documents"); revalidatePath("/staff/documents"); revalidatePath("/admin/applications");
  return { ok: true as const };
}

export async function rejectDocumentAction(documentId: string, reason: string) {
  const admin = await requireRole("ADMIN");
  if (!reason.trim()) return { ok: false as const, error: "Rejection reason is required." };
  const doc = await db.document.findUnique({ where: { id: documentId } });
  if (!doc) return { ok: false as const, error: "Document not found." };
  if (!canTransitionDocument(doc.status, "REJECTED")) return { ok: false as const, error: `Cannot reject document from ${doc.status}.` };
  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.document.update({ where: { id: documentId }, data: { status: "REJECTED", verifiedById: admin.id, verifiedAt: new Date(), rejectionReason: reason.trim() } });
    await audit(tx, { actorId: admin.id, action: "DOCUMENT_REJECTED", entityType: "Document", entityId: documentId, before: { status: doc.status }, after: { status: "REJECTED" }, metadata: { reason } });
  });
  revalidatePath("/admin/documents"); revalidatePath("/staff/documents"); revalidatePath("/admin/applications");
  return { ok: true as const };
}

export async function getSignedDocumentUrlAction(documentId: string) {
  const user = await requireAuth();
  const doc = await db.document.findUnique({ where: { id: documentId }, include: { lead: { select: { currentAssigneeId: true } } } });
  if (!doc) return { ok: false as const, error: "Not found." };
  if (!canViewDocument(user, doc)) return { ok: false as const, error: "Forbidden." };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage.from(getBucket()).createSignedUrl(doc.storageKey, 120);
  if (error || !data?.signedUrl) return { ok: false as const, error: error?.message || "Could not create signed URL." };
  return { ok: true as const, url: data.signedUrl };
}
