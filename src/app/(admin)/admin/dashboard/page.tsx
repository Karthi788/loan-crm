import { requireRole } from "@/server/auth/guards";
import { getAdminDashboard } from "@/server/services/dashboard.service";
import { formatINR } from "@/lib/utils";
import { DashboardCharts } from "@/components/admin/dashboard-charts";

export default async function AdminDashboardPage() {
  await requireRole("ADMIN");
  const d = await getAdminDashboard();
  const stages = ["DOCUMENTS_PENDING","SUBMITTED_TO_BANK","UNDER_REVIEW","APPROVED","REJECTED","DISBURSED","CLOSED"];
  const stageData = stages.map(s => ({ stage: s.replaceAll("_"," "), count: d.stageMap[s] || 0 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Today&apos;s operations snapshot (Asia/Kolkata).</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Calls today vs target" value={`${d.callsToday} / ${d.targetToday}`} sub={d.callsToday >= d.targetToday ? "Target met" : `${Math.max(0, d.targetToday-d.callsToday)} remaining`} />
        <Card label="Interested leads" value={String(d.interestedLeads)} sub="Leads marked interested" />
        <Card label="Follow-ups pending" value={String(d.pendingFollowUps)} sub={`${d.overdueFollowUps} overdue`} />
        <Card label="Approved / Disbursed" value={formatINR(d.approvedAmount)} sub={`Disbursed: ${formatINR(d.disbursedAmount)}`} />
      </div>

      <DashboardCharts stageData={stageData} leaderboard={d.leaderboard} />

      <div className="rounded-xl border bg-white p-4">
        <h2 className="font-semibold text-slate-900">Applications by stage</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map(s => (
            <div key={s} className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">{s.replaceAll("_"," ")}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{d.stageMap[s] || 0}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}
