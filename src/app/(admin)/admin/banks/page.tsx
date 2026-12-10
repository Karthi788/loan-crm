import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { BanksClient } from "@/components/admin/banks-client";

export default async function BanksPage() {
  await requireRole("ADMIN");
  const [banks, schemes] = await Promise.all([
    db.bank.findMany({ orderBy: { name: "asc" } }),
    db.loanScheme.findMany({ include: { bank: { select: { name: true } } }, orderBy: [{ bank: { name: "asc" } }, { name: "asc" }] }),
  ]);
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold text-slate-900">Banks & Loan Schemes</h1><p className="text-sm text-slate-500">Manage partner banks and their loan schemes.</p></div>
      <BanksClient banks={banks.map(b=>({id:b.id,name:b.name,code:b.code,isActive:b.isActive}))} schemes={schemes.map(s=>({id:s.id,bankId:s.bankId,bankName:s.bank.name,name:s.name,interestRate:Number(s.interestRate),minAmount:Number(s.minAmount),maxAmount:Number(s.maxAmount),tenureMinMonths:s.tenureMinMonths,tenureMaxMonths:s.tenureMaxMonths,processingFeePct:s.processingFeePct?Number(s.processingFeePct):null,requiredDocuments:s.requiredDocuments,isActive:s.isActive}))} />
    </div>
  );
}
