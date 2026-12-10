import { requireRole } from "@/server/auth/guards";
import { getReports } from "@/server/services/reports.service";
import { formatINR } from "@/lib/utils";
import { APP_STATUSES, CALL_OUTCOMES, LEAD_STATUSES } from "@/lib/constants";
import { ReportsCharts } from "@/components/admin/reports-charts";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string };
}) {
  await requireRole("ADMIN");
  const data = await getReports(searchParams.from, searchParams.to);
  const { fromKey, toKey } = data.range;

  const pipeline = LEAD_STATUSES.map((s) => ({ name: s.replaceAll("_", " "), value: data.leads.byStatus[s] || 0 }));
  const stages = APP_STATUSES.map((s) => ({ name: s.replaceAll("_", " "), value: data.applications.byStatus[s] || 0 }));
  const outcomes = CALL_OUTCOMES.map((o) => ({ name: o.replaceAll("_", " "), value: data.calls.byOutcome[o] || 0 })).filter((o) => o.value > 0);

  const exportQuery = (type: string) => `/api/reports/export?type=${type}&from=${fromKey}&to=${toKey}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500">Operational metrics for {fromKey} to {toKey} (IST). Export any dataset as CSV.</p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 lg:flex-row lg:items-end lg:justify-between">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">From</label>
            <input type="date" name="from" defaultValue={fromKey} className="rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">To</label>
            <input type="date" name="to" defaultValue={toKey} className="rounded-lg border px-3 py-2 text-sm" />
          </div>
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Apply range</button>
        </form>

        <div className="flex flex-wrap gap-2">
          {[
            ["leads", "Leads CSV"],
            ["calls", "Calls CSV"],
            ["applications", "Applications CSV"],
            ["followups", "Follow-ups CSV"],
            ["staff", "Staff CSV"],
          ].map(([type, label]) => (
            <a key={type} href={exportQuery(type)} className="rounded-lg border px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              {label}
            </a>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Calls logged" value={String(data.calls.total)} sub={`${data.staff.length} active staff`} />
        <Card label="Leads created" value={String(data.leads.createdInRange)} sub={`${data.leads.convertedInRange} converted in range`} />
        <Card label="Applications created" value={String(data.applications.createdInRange)} sub={`${data.leads.total} leads total`} />
        <Card
          label="Follow-ups"
          value={`${data.followUps.pending} pending`}
          sub={`${data.followUps.overdue} overdue / ${data.followUps.completedInRange} done in range`}
        />
        <Card label="Approved amount" value={formatINR(data.applications.approvedAmount)} sub="Approved in selected range" />
        <Card label="Disbursed amount" value={formatINR(data.applications.disbursedAmount)} sub="Disbursed in selected range" />
        <Card label="Follow-ups today" value={String(data.followUps.today)} sub="Due today (IST)" />
        <Card label="Conversion rate" value={`${data.leads.total ? Math.round((data.leads.byStatus.CONVERTED || 0) / data.leads.total * 100) : 0}%`} sub="All-time converted / total" />
      </div>

      <ReportsCharts daily={data.calls.daily} outcomes={outcomes} pipeline={pipeline} stages={stages} />

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="overflow-x-auto rounded-xl border bg-white">
          <div className="border-b px-4 py-3">
            <h2 className="font-semibold text-slate-900">Staff performance</h2>
            <p className="text-sm text-slate-500">Calls and activity in the selected range.</p>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Calls</th>
                <th className="px-4 py-3">Conversions</th>
                <th className="px-4 py-3">Applications</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                  <td className="px-4 py-3">{s.calls}</td>
                  <td className="px-4 py-3">{s.conversions}</td>
                  <td className="px-4 py-3">{s.applications}</td>
                </tr>
              ))}
              {data.staff.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No active staff.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <div className="border-b px-4 py-3">
            <h2 className="font-semibold text-slate-900">Lead status breakdown</h2>
            <p className="text-sm text-slate-500">Current pipeline across the CRM.</p>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Current</th>
                <th className="px-4 py-3">Created in range</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {LEAD_STATUSES.map((s) => (
                <tr key={s}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.replaceAll("_", " ")}</td>
                  <td className="px-4 py-3">{data.leads.byStatus[s] || 0}</td>
                  <td className="px-4 py-3">{data.leads.createdByStatus[s] || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
