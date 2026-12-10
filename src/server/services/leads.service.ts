"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { normalizePhone } from "@/lib/utils";
import { audit } from "./audit.service";

const createLeadSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().optional(),
  source: z.string().optional(),
  loanAmount: z.string().optional(),
  notes: z.string().optional(),
});

export async function createLeadAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = createLeadSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false as const, error: "Invalid lead data." };
  const phone = normalizePhone(parsed.data.phone);
  if (phone.length < 10) return { ok: false as const, error: "Phone number looks invalid." };
  const dup = await db.lead.findFirst({ where: { phone }, select: { id: true, name: true } });
  const lead = await db.lead.create({
    data: {
      name: parsed.data.name.trim(),
      phone,
      email: parsed.data.email || null,
      city: parsed.data.city || null,
      source: parsed.data.source || null,
      loanAmount: parsed.data.loanAmount ? Number(parsed.data.loanAmount) : null,
      notes: parsed.data.notes || null,
      status: "NEW",
    },
  });
  await audit(db, { actorId: admin.id, action: "LEAD_CREATED", entityType: "Lead", entityId: lead.id, after: { name: lead.name, phone: lead.phone } });
  revalidatePath("/admin/leads");
  return { ok: true as const, leadId: lead.id, duplicateOf: dup?.id ?? null, warning: dup ? `Duplicate phone exists (${dup.name}). Lead was still created.` : null };
}

export async function bulkCreateLeadsAction(rows: { name: string; phone: string; email?: string; city?: string; source?: string; loanAmount?: string | number; notes?: string }[]) {
  const admin = await requireRole("ADMIN");
  const cleaned = rows.map((r) => ({
    name: String(r.name || "").trim(),
    phone: normalizePhone(String(r.phone || "")),
    email: r.email ? String(r.email).trim() : null,
    city: r.city ? String(r.city).trim() : null,
    source: r.source ? String(r.source).trim() : null,
    loanAmount: r.loanAmount ? Number(String(r.loanAmount).replace(/,/g, "")) : null,
    notes: r.notes ? String(r.notes).trim() : null,
    status: "NEW" as const,
  })).filter(r => r.name && r.phone.length >= 10);

  const phones = cleaned.map(r => r.phone);
  const existing = await db.lead.findMany({ where: { phone: { in: phones } }, select: { phone: true } });
  const existingSet = new Set(existing.map(e => e.phone));
  const seen = new Set<string>();
  const toCreate: typeof cleaned = [];
  let inFileDuplicates = 0;
  let dbDuplicates = 0;
  for (const row of cleaned) {
    if (seen.has(row.phone)) { inFileDuplicates++; continue; }
    seen.add(row.phone);
    if (existingSet.has(row.phone)) { dbDuplicates++; /* skip db duplicates */ continue; }
    toCreate.push(row);
  }
  if (toCreate.length) {
    await db.lead.createMany({ data: toCreate });
  }
  await audit(db, { actorId: admin.id, action: "LEADS_BULK_IMPORTED", entityType: "Lead", entityId: "bulk", metadata: { submitted: rows.length, created: toCreate.length, dbDuplicates, inFileDuplicates } });
  revalidatePath("/admin/leads");
  return { ok: true as const, created: toCreate.length, dbDuplicates, inFileDuplicates, skipped: rows.length - toCreate.length };
}
