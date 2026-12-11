import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { formatINR } from "@/lib/utils";

export default async function StaffInterestedPage() {
  const user = await requireRole("STAFF");
  const [interested, notInterested] = await Promise.all([
    db.lead.findMany({ where: { currentAssigneeId: user.id, status: "INTERESTED" }, orderBy: { updatedAt: "desc" } }),
    db.lead.findMany({ where: { currentAssigneeId: user.id, status: "NOT_INTERESTED" }, orderBy: { updatedAt: "desc" }, take: 100 }),
  ]);
  type Row = { id: string; name: string; phone: string; city: string | null; loanAmount: unknown };
  const Section = ({title, rows}:{title:string; rows:Row[]}) => (
    <div className="rounded-xl border bg-white overflow-x-auto">
      <div className="border-b px-4 py-3 font-semibold text-slate-900">{title} ({rows.length})</div>
      <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Name</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">City</th><th className="px-3 py-3">Loan</th><th className="px-3 py-3">Action</th></tr></thead>
      <tbody className="divide-y">{rows.map(l=><tr key={l.id}><td className="px-3 py-3 font-medium">{l.name}</td><td className="px-3 py-3">{l.phone}</td><td className="px-3 py-3">{l.city||"-"}</td><td className="px-3 py-3">{l.loanAmount != null ? formatINR(Number(l.loanAmount)) : "-"}</td><td className="px-3 py-3"><a className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white" href={`tel:${l.phone}`}>Call</a></td></tr>)}{rows.length===0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">None.</td></tr>}</tbody></table>
    </div>
  );
  return <div className="space-y-4"><div><h1 className="text-2xl font-bold text-slate-900">Interested / Not Interested</h1><p className="text-sm text-slate-500">Track lead interest outcomes.</p></div><Section title="Interested leads" rows={interested} /><Section title="Not interested leads" rows={notInterested} /></div>;
}
