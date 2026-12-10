import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { AdminDocumentsClient } from "@/components/admin/documents-client";

export const dynamic = "force-dynamic";

export default async function MobileDocumentsPage() {
  await requireRole("ADMIN");
  const docs = await db.document.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: { lead: { select: { name: true, phone: true } }, uploadedBy: { select: { name: true } }, application: { select: { id: true, referenceNumber: true } } },
  });
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Documents</h1>
        <p className="text-xs text-slate-500">Verify or reject uploaded documents.</p>
      </div>
      <AdminDocumentsClient
        docs={docs.map((d) => ({
          id: d.id,
          leadName: d.lead.name,
          leadPhone: d.lead.phone,
          type: d.type,
          fileName: d.fileName,
          status: d.status,
          rejectionReason: d.rejectionReason,
          uploadedBy: d.uploadedBy.name,
          applicationRef: d.application?.referenceNumber ?? d.applicationId ?? "-",
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
