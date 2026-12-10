import { requireRole } from "@/server/auth/guards";
import { getAdminDashboard } from "@/server/services/dashboard.service";
import { formatINR } from "@/lib/utils";

export default async function MobileAdminDashboard() {
  await requireRole("ADMIN");
  const d = await getAdminDashboard();
  const cards = [
    ["Calls today", `${d.callsToday}/${d.targetToday}`],
    ["Interested leads", String(d.interestedLeads)],
    ["Pending follow-ups", String(d.pendingFollowUps)],
    ["Overdue follow-ups", String(d.overdueFollowUps)],
    ["Approved amount", formatINR(d.approvedAmount)],
    ["Disbursed amount", formatINR(d.disbursedAmount)],
  ];
  return <div className="space-y-3">
    <div><h1 className="text-lg font-bold text-slate-900">Dashboard</h1><p className="text-xs text-slate-500">Today snapshot (IST)</p></div>
    <div className="grid grid-cols-2 gap-2">
      {cards.map(([label,value]) => <div key={label} className="rounded-xl border bg-white p-3"><div className="text-[11px] text-slate-500">{label}</div><div className="mt-1 text-base font-bold text-slate-900">{value}</div></div>)}
    </div>
    <div className="rounded-xl border bg-white p-3">
      <div className="mb-2 text-sm font-semibold text-slate-900">Applications by stage</div>
      <div className="space-y-2">
        {["DOCUMENTS_PENDING","SUBMITTED_TO_BANK","UNDER_REVIEW","APPROVED","REJECTED","DISBURSED","CLOSED"].map(s => (
          <div key={s} className="flex items-center justify-between text-xs"><span className="text-slate-600">{s.replaceAll("_"," ")}</span><span className="font-semibold text-slate-900">{d.stageMap[s] || 0}</span></div>
        ))}
      </div>
    </div>
    <div className="rounded-xl border bg-white p-3">
      <div className="mb-2 text-sm font-semibold text-slate-900">Top staff (today calls)</div>
      <div className="space-y-2">
        {d.leaderboard.slice(0,5).map((s)=> <div key={s.name} className="flex items-center justify-between text-xs"><span className="text-slate-700">{s.name}</span><span className="font-semibold">{s.callsToday}</span></div>)}
        {d.leaderboard.length===0 && <div className="text-xs text-slate-500">No data.</div>}
      </div>
    </div>
  </div>;
}
