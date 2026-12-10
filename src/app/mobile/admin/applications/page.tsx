import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { ApplicationsClient } from "@/components/admin/applications-client";

export const dynamic = "force-dynamic";

export default async function MobileApplicationsPage() {
  await requireRole("ADMIN");
  const [apps, leads, banks, schemes] = await Promise.all([
    db.loanApplication.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        lead: { select: { id: true, name: true, phone: true } },
        bank: { select: { name: true } },
        scheme: { select: { name: true, requiredDocuments: true } },
        assignedTo: { select: { name: true } },
        documents: true,
        statusHistory: { orderBy: { changedAt: "desc" }, take: 5, include: { changedBy: { select: { name: true } } } },
      },
    }),
    db.lead.findMany({ where: { status: { in: ["ASSIGNED", "CONTACTED", "INTERESTED", "FOLLOW_UP", "CONVERTED"] } }, orderBy: { createdAt: "desc" }, take: 500, select: { id: true, name: true, phone: true } }),
    db.bank.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.loanScheme.findMany({ where: { isActive: true }, select: { id: true, name: true, bankId: true, requiredDocuments: true, minAmount: true, maxAmount: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Applications</h1>
        <p className="text-xs text-slate-500">Create applications and move them through bank stages.</p>
      </div>
      <ApplicationsClient
        apps={apps.map((a) => ({
          id: a.id,
          referenceNumber: a.referenceNumber,
          status: a.status,
          requestedAmount: Number(a.requestedAmount),
          approvedAmount: a.approvedAmount ? Number(a.approvedAmount) : null,
          disbursedAmount: a.disbursedAmount ? Number(a.disbursedAmount) : null,
          rejectionReason: a.rejectionReason,
          createdAt: a.createdAt.toISOString(),
          lead: a.lead,
          bankName: a.bank.name,
          schemeName: a.scheme.name,
          requiredDocuments: a.scheme.requiredDocuments,
          assignedTo: a.assignedTo.name,
          docs: a.documents.map((d) => ({ id: d.id, type: d.type, status: d.status, fileName: d.fileName })),
          history: a.statusHistory.map((h) => ({ id: h.id, fromStatus: h.fromStatus, toStatus: h.toStatus, changedAt: h.changedAt.toISOString(), by: h.changedBy.name, note: h.note })),
        }))}
        leads={leads}
        banks={banks}
        schemes={schemes.map((s) => ({ ...s, minAmount: Number(s.minAmount), maxAmount: Number(s.maxAmount) }))}
      />
    </div>
  );
}
