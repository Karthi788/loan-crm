import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { istDayRange } from "@/lib/time";
import { StaffDashboardClient } from "@/components/staff/dashboard-client";

export default async function StaffDashboardPage() {
  const user = await requireRole("STAFF");
  const { start, end, key } = istDayRange(new Date());
  const todayDate = new Date(`${key}T00:00:00.000Z`);

  const [leads, callsToday, target, followUpsDue] = await Promise.all([
    db.lead.findMany({
      where: { currentAssigneeId: user.id, status: { in: ["ASSIGNED", "CONTACTED", "FOLLOW_UP", "INTERESTED", "NEW"] } },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      take: 50,
      include: { followUps: { where: { status: "PENDING" }, orderBy: { dueAt: "asc" }, take: 1 } },
    }),
    db.callLog.count({ where: { userId: user.id, calledAt: { gte: start, lte: end } } }),
    db.dailyTarget.findUnique({ where: { userId_date: { userId: user.id, date: todayDate } } }).catch(() => null),
    db.followUp.count({ where: { userId: user.id, status: "PENDING", dueAt: { lte: end } } }),
  ]);

  const targetCount = target?.targetCount ?? 100;
  const items = leads.map((l) => ({
    id: l.id,
    name: l.name,
    phone: l.phone,
    city: l.city,
    source: l.source,
    status: l.status,
    loanAmount: l.loanAmount ? Number(l.loanAmount) : null,
    notes: l.notes,
    nextFollowUp: l.followUps[0]?.dueAt.toISOString() ?? null,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Today&apos;s Calling Queue</h1>
        <p className="text-sm text-slate-500">Work through assigned leads, log outcomes quickly, and move to the next call.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Calls today" value={`${callsToday} / ${targetCount}`} sub={callsToday >= targetCount ? "Target reached" : `${Math.max(0, targetCount - callsToday)} remaining`} />
        <StatCard label="Assigned queue" value={String(items.length)} sub="Leads ready to work" />
        <StatCard label="Follow-ups due" value={String(followUpsDue)} sub="Due today or overdue" />
        <StatCard label="Progress" value={`${Math.min(100, Math.round((callsToday / Math.max(1, targetCount)) * 100))}%`} sub="Daily target completion" />
      </div>

      <StaffDashboardClient initialLeads={items} initialCallsToday={callsToday} targetCount={targetCount} />
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  );
}
