import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { BanksClient } from "@/components/admin/banks-client";

export const dynamic = "force-dynamic";

export default async function MobileBanksPage() {
  await requireRole("ADMIN");
  const [banks, schemes] = await Promise.all([
    db.bank.findMany({ orderBy: { name: "asc" } }),
    db.loanScheme.findMany({ include: { bank: { select: { name: true } } }, orderBy: [{ bank: { name: "asc" } }, { name: "asc" }] }),
  ]);
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Banks & Schemes</h1>
        <p className="text-xs text-slate-500">Add partner banks and loan schemes.</p>
      </div>
      <BanksClient
        banks={banks.map((b) => ({ id: b.id, name: b.name, code: b.code, isActive: b.isActive }))}
        schemes={schemes.map((s) => ({
          id: s.id,
          bankId: s.bankId,
          bankName: s.bank.name,
          name: s.name,
          interestRate: Number(s.interestRate),
          minAmount: Number(s.minAmount),
          maxAmount: Number(s.maxAmount),
          tenureMinMonths: s.tenureMinMonths,
          tenureMaxMonths: s.tenureMaxMonths,
          processingFeePct: s.processingFeePct ? Number(s.processingFeePct) : null,
          requiredDocuments: s.requiredDocuments,
          isActive: s.isActive,
        }))}
      />
    </div>
  );
}
