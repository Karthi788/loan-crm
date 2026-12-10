import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { StaffDocumentsClient } from "@/components/staff/documents-client";

export default async function StaffDocumentsPage() {
  const user = await requireRole("STAFF");
  const [leads, apps, docs] = await Promise.all([
    db.lead.findMany({ where: { currentAssigneeId: user.id }, select: { id: true, name: true, phone: true }, orderBy: { updatedAt: "desc" }, take: 200 }),
    db.loanApplication.findMany({ where: { assignedToId: user.id }, select: { id: true, referenceNumber: true, leadId: true, lead: { select: { name: true } }, scheme: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.document.findMany({ where: { lead: { currentAssigneeId: user.id } }, orderBy: { createdAt: "desc" }, take: 100, include: { lead: { select: { name: true } }, application: { select: { referenceNumber: true } } } }),
  ]);
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-bold text-slate-900">Documents</h1><p className="text-sm text-slate-500">Upload lead/application documents. Rejected documents can be re-uploaded.</p></div>
    <StaffDocumentsClient
      leads={leads}
      applications={apps.map(a=>({id:a.id,label:`${a.lead.name} - ${a.scheme.name} (${a.referenceNumber || a.id.slice(-6)})`, leadId:a.leadId}))}
      docs={docs.map(d=>({id:d.id, leadName:d.lead.name, type:d.type, fileName:d.fileName, status:d.status, rejectionReason:d.rejectionReason, applicationRef:d.application?.referenceNumber || "-", createdAt:d.createdAt.toISOString()}))}
    />
  </div>;
}
