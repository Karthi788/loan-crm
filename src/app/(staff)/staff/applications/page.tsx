import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { StaffApplicationsClient } from "@/components/staff/applications-client";

export default async function StaffApplicationsPage() {
  const user = await requireRole("STAFF");
  const [apps, leads, banks, schemes] = await Promise.all([
    db.loanApplication.findMany({ where: { assignedToId: user.id }, orderBy: { createdAt: "desc" }, take: 200, include: { lead: {select:{id:true,name:true,phone:true}}, bank:{select:{name:true}}, scheme:{select:{name:true,requiredDocuments:true}}, documents:true, statusHistory:{orderBy:{changedAt:"desc"}, take:5, include:{changedBy:{select:{name:true}}}} } }),
    db.lead.findMany({ where: { currentAssigneeId: user.id, status: { in: ["ASSIGNED","CONTACTED","INTERESTED","FOLLOW_UP","CONVERTED"] } }, orderBy: { createdAt: "desc" }, take: 300, select: { id:true,name:true,phone:true } }),
    db.bank.findMany({ where: { isActive: true }, select: { id:true,name:true }, orderBy:{name:"asc"} }),
    db.loanScheme.findMany({ where: { isActive: true }, select: { id:true,name:true,bankId:true,requiredDocuments:true,minAmount:true,maxAmount:true }, orderBy:{name:"asc"} }),
  ]);
  return <div className="space-y-4"><div><h1 className="text-2xl font-bold text-slate-900">Applications</h1><p className="text-sm text-slate-500">Create and track loan applications for your leads.</p></div>
    <StaffApplicationsClient
      apps={apps.map(a=>({id:a.id,referenceNumber:a.referenceNumber,status:a.status,requestedAmount:Number(a.requestedAmount),approvedAmount:a.approvedAmount?Number(a.approvedAmount):null,disbursedAmount:a.disbursedAmount?Number(a.disbursedAmount):null,rejectionReason:a.rejectionReason,createdAt:a.createdAt.toISOString(),lead:a.lead,bankName:a.bank.name,schemeName:a.scheme.name,requiredDocuments:a.scheme.requiredDocuments,docs:a.documents.map(d=>({id:d.id,type:d.type,status:d.status,fileName:d.fileName})), history:a.statusHistory.map(h=>({id:h.id,fromStatus:h.fromStatus,toStatus:h.toStatus,changedAt:h.changedAt.toISOString(),by:h.changedBy.name,note:h.note})) }))}
      leads={leads} banks={banks} schemes={schemes.map(s=>({...s,minAmount:Number(s.minAmount),maxAmount:Number(s.maxAmount)}))} />
  </div>;
}
