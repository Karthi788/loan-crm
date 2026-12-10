import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { AdminDocumentsClient } from "@/components/admin/documents-client";

export default async function AdminDocumentsPage() {
  await requireRole("ADMIN");
  const docs = await db.document.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: { lead: { select: { name: true, phone: true } }, uploadedBy: { select: { name: true } }, application: { select: { id: true, referenceNumber: true } } },
  });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Document Verification</h1>
        <p className="text-sm text-slate-500">Review uploaded documents. Rejection requires a reason.</p>
      </div>
      <AdminDocumentsClient docs={docs.map(d => ({ id: d.id, leadName: d.lead.name, leadPhone: d.lead.phone, type: d.type, fileName: d.fileName, status: d.status, rejectionReason: d.rejectionReason, uploadedBy: d.uploadedBy.name, applicationRef: d.application?.referenceNumber ?? d.applicationId ?? "-", createdAt: d.createdAt.toISOString() }))} />
    </div>
  );
}
