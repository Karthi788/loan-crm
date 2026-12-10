import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { istDayRange } from "@/lib/time";
import { StaffPerformanceCharts } from "@/components/staff/performance-charts";

export default async function StaffPerformancePage() {
  const user = await requireRole("STAFF");
  const since = new Date(); since.setDate(since.getDate() - 29); since.setHours(0,0,0,0);
  const [calls, logs] = await Promise.all([
    db.callLog.findMany({ where: { userId: user.id, calledAt: { gte: since } }, select: { calledAt: true, outcome: true } }),
    db.lead.count({ where: { currentAssigneeId: user.id, status: "CONVERTED" } }),
  ]);
  const byDay = new Map<string, number>();
  const byOutcome = new Map<string, number>();
  for (const c of calls) {
    const day = c.calledAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    byDay.set(day, (byDay.get(day)||0)+1);
    byOutcome.set(c.outcome, (byOutcome.get(c.outcome)||0)+1);
  }
  const days: { day: string; calls: number }[] = [];
  for (let i=29;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const key=d.toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}); days.push({day:key.slice(5), calls: byDay.get(key)||0}); }
  const outcomes = Array.from(byOutcome.entries()).map(([name,value])=>({name, value}));
  const { start, end } = istDayRange(new Date());
  const todayCalls = await db.callLog.count({ where: { userId: user.id, calledAt: { gte: start, lte: end } } });
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-bold text-slate-900">My Performance</h1><p className="text-sm text-slate-500">Last 30 days activity.</p></div>
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-xl border bg-white p-4"><div className="text-sm text-slate-500">Calls today</div><div className="mt-2 text-2xl font-bold">{todayCalls}</div></div>
      <div className="rounded-xl border bg-white p-4"><div className="text-sm text-slate-500">Calls (30 days)</div><div className="mt-2 text-2xl font-bold">{calls.length}</div></div>
      <div className="rounded-xl border bg-white p-4"><div className="text-sm text-slate-500">Converted leads</div><div className="mt-2 text-2xl font-bold">{logs}</div></div>
    </div>
    <StaffPerformanceCharts days={days} outcomes={outcomes} />
  </div>;
}
