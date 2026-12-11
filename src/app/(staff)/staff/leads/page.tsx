import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { formatINR } from "@/lib/utils";

export default async function StaffLeadsPage() {
  const user = await requireRole("STAFF");
  const leads = await db.lead.findMany({ where: { currentAssigneeId: user.id }, orderBy: { updatedAt: "desc" }, take: 200 });
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-bold text-slate-900">My Leads</h1><p className="text-sm text-slate-500">All leads assigned to you.</p></div>
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Name</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">City</th><th className="px-3 py-3">Loan</th><th className="px-3 py-3">Action</th></tr></thead>
      <tbody className="divide-y">{leads.map(l => <tr key={l.id}><td className="px-3 py-3 font-medium">{l.name}<div className="text-xs text-slate-500">{l.source||"-"}</div></td><td className="px-3 py-3">{l.phone}</td><td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{l.status}</span></td><td className="px-3 py-3">{l.city||"-"}</td><td className="px-3 py-3">{l.loanAmount != null ? formatINR(Number(l.loanAmount)) : "-"}</td><td className="px-3 py-3"><a className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white" href={`tel:${l.phone}`}>Call</a></td></tr>)}
      {leads.length===0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500">No leads assigned.</td></tr>}</tbody></table>
    </div>
  </div>;
}
