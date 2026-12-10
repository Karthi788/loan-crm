import Link from "next/link";
import { requireRole } from "@/server/auth/guards";
import { getReports } from "@/server/services/reports.service";
import { formatINR } from "@/lib/utils";
import { APP_STATUSES, CALL_OUTCOMES, LEAD_STATUSES } from "@/lib/constants";
import { ReportsCharts } from "@/components/admin/reports-charts";

export const dynamic = "force-dynamic";

export default async function MobileReportsPage({ searchParams }: { searchParams: { from?: string; to?: string } }) {
  await requireRole("ADMIN");
  const data = await getReports(searchParams.from, searchParams.to);
  const { fromKey, toKey } = data.range;

  const pipeline = LEAD_STATUSES.map((s) => ({ name: s.replaceAll("_", " "), value: data.leads.byStatus[s] || 0 }));
  const stages = APP_STATUSES.map((s) => ({ name: s.replaceAll("_", " "), value: data.applications.byStatus[s] || 0 }));
  const outcomes = CALL_OUTCOMES.map((o) => ({ name: o.replaceAll("_", " "), value: data.calls.byOutcome[o] || 0 })).filter((o) => o.value > 0);
  const q = (type: string) => `/api/reports/export?type=${type}&from=${fromKey}&to=${toKey}`;

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Reports</h1>
        <p className="text-xs text-slate-500">{fromKey} to {toKey} (IST)</p>
      </div>

      <form method="get" className="grid grid-cols-2 gap-2 rounded-xl border bg-white p-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-600">From</label>
          <input type="date" name="from" defaultValue={fromKey} className="w-full rounded-lg border px-2 py-1.5 text-xs" />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-600">To</label>
          <input type="date" name="to" defaultValue={toKey} className="w-full rounded-lg border px-2 py-1.5 text-xs" />
        </div>
        <button className="col-span-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white">Apply range</button>
      </form>

      <div className="grid grid-cols-2 gap-2">
        {[
          ["Calls", String(data.calls.total)],
          ["Leads created", String(data.leads.createdInRange)],
          ["Applications", String(data.applications.createdInRange)],
          ["Follow-ups pending", String(data.followUps.pending)],
          ["Approved", formatINR(data.applications.approvedAmount)],
          ["Disbursed", formatINR(data.applications.disbursedAmount)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-white p-3">
            <div className="text-[11px] text-slate-500">{label}</div>
            <div className="mt-1 text-base font-bold text-slate-900">{value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-white p-3">
        <div className="mb-2 text-sm font-semibold text-slate-900">Export CSV</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            ["leads", "Leads"],
            ["calls", "Calls"],
            ["applications", "Applications"],
            ["followups", "Follow-ups"],
            ["staff", "Staff"],
          ].map(([type, label]) => (
            <a key={type} href={q(type)} className="rounded-lg border bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">{label} CSV</a>
          ))}
        </div>
      </div>

      <ReportsCharts daily={data.calls.daily} outcomes={outcomes} pipeline={pipeline} stages={stages} />

      <div className="rounded-xl border bg-white">
        <div className="border-b px-3 py-2 text-sm font-semibold text-slate-900">Top staff</div>
        <div className="divide-y">
          {data.staff.slice(0, 8).map((s) => (
            <div key={s.id} className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-slate-700">{s.name}</span>
              <span className="font-medium text-slate-900">{s.calls} calls · {s.conversions} conv</span>
            </div>
          ))}
          {data.staff.length === 0 && <div className="px-3 py-4 text-xs text-slate-500">No staff.</div>}
        </div>
      </div>

      <Link href="/admin/reports" className="block rounded-lg border bg-white px-3 py-2 text-center text-xs font-medium text-slate-700">Open full desktop reports</Link>
    </div>
  );
}
