import { db } from "@/server/db";

export async function getCustomersForAdmin(take = 300) {
  const leads = await db.lead.findMany({
    orderBy: { updatedAt: "desc" },
    take,
    include: {
      currentAssignee: { select: { name: true } },
      callLogs: { orderBy: { calledAt: "desc" }, take: 5, include: { user: { select: { name: true } } } },
      followUps: { where: { status: "PENDING" }, orderBy: { dueAt: "asc" }, take: 3 },
      applications: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { bank: { select: { name: true } }, scheme: { select: { name: true } } },
      },
      documents: { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, type: true, status: true, fileName: true, createdAt: true } },
    },
  });

  return leads.map((l) => ({
    id: l.id,
    name: l.name,
    phone: l.phone,
    email: l.email,
    city: l.city,
    source: l.source,
    status: l.status,
    loanAmount: l.loanAmount ? Number(l.loanAmount) : null,
    createdAt: l.createdAt.toISOString(),
    assignee: l.currentAssignee?.name ?? null,
    calls: l.callLogs.map((c) => ({ id: c.id, outcome: c.outcome, remarks: c.remarks, calledAt: c.calledAt.toISOString(), by: c.user.name })),
    followUps: l.followUps.map((f) => ({ id: f.id, dueAt: f.dueAt.toISOString(), note: f.note, status: f.status })),
    applications: l.applications.map((a) => ({
      id: a.id,
      referenceNumber: a.referenceNumber,
      status: a.status,
      requestedAmount: Number(a.requestedAmount),
      approvedAmount: a.approvedAmount != null ? Number(a.approvedAmount) : null,
      disbursedAmount: a.disbursedAmount != null ? Number(a.disbursedAmount) : null,
      bankName: a.bank.name,
      schemeName: a.scheme.name,
    })),
    documents: l.documents.map((d) => ({ id: d.id, type: d.type, status: d.status, fileName: d.fileName, createdAt: d.createdAt.toISOString() })),
  }));
}
