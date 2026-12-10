"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { audit } from "./audit.service";
import type { DocumentType } from "@prisma/client";

export async function createBankAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim();
  if (!name) return { ok: false as const, error: "Bank name required." };
  const bank = await db.bank.create({ data: { name, code: code || null } });
  await audit(db, { actorId: admin.id, action: "BANK_CREATED", entityType: "Bank", entityId: bank.id, after: { name } });
  revalidatePath("/admin/banks"); revalidatePath("/mobile/admin/banks");
  return { ok: true as const };
}

export async function toggleBankAction(id: string, isActive: boolean) {
  const admin = await requireRole("ADMIN");
  await db.bank.update({ where: { id }, data: { isActive } });
  await audit(db, { actorId: admin.id, action: "BANK_TOGGLED", entityType: "Bank", entityId: id, after: { isActive } });
  revalidatePath("/admin/banks"); revalidatePath("/mobile/admin/banks");
  return { ok: true as const };
}

export async function createSchemeAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const bankId = String(formData.get("bankId") || "");
  const name = String(formData.get("name") || "").trim();
  const interestRate = Number(formData.get("interestRate") || 0);
  const minAmount = Number(formData.get("minAmount") || 0);
  const maxAmount = Number(formData.get("maxAmount") || 0);
  const tenureMinMonths = Number(formData.get("tenureMinMonths") || 0);
  const tenureMaxMonths = Number(formData.get("tenureMaxMonths") || 0);
  const processingFeePct = formData.get("processingFeePct") ? Number(formData.get("processingFeePct")) : null;
  const requiredDocuments = formData.getAll("requiredDocuments").map(String) as DocumentType[];
  if (!bankId || !name || !interestRate || !minAmount || !maxAmount || !tenureMinMonths || !tenureMaxMonths) {
    return { ok: false as const, error: "All scheme fields are required." };
  }
  const scheme = await db.loanScheme.create({ data: { bankId, name, interestRate, minAmount, maxAmount, tenureMinMonths, tenureMaxMonths, processingFeePct, requiredDocuments } });
  await audit(db, { actorId: admin.id, action: "SCHEME_CREATED", entityType: "LoanScheme", entityId: scheme.id, after: { name, bankId } });
  revalidatePath("/admin/banks"); revalidatePath("/mobile/admin/banks");
  return { ok: true as const };
}

export async function toggleSchemeAction(id: string, isActive: boolean) {
  const admin = await requireRole("ADMIN");
  await db.loanScheme.update({ where: { id }, data: { isActive } });
  await audit(db, { actorId: admin.id, action: "SCHEME_TOGGLED", entityType: "LoanScheme", entityId: id, after: { isActive } });
  revalidatePath("/admin/banks"); revalidatePath("/mobile/admin/banks");
  return { ok: true as const };
}
