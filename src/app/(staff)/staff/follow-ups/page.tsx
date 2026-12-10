import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { istDayRange } from "@/lib/time";
import { FollowUpsClient } from "@/components/staff/followups-client";

export default async function StaffFollowUpsPage() {
  const user = await requireRole("STAFF");
  const { start, end } = istDayRange(new Date());
  const items = await db.followUp.findMany({
    where: { userId: user.id, status: "PENDING" },
    include: { lead: { select: { id: true, name: true, phone: true, status: true } } },
    orderBy: { dueAt: "asc" },
    take: 200,
  });
  const mapped = items.map(f => ({ id: f.id, dueAt: f.dueAt.toISOString(), note: f.note, lead: f.lead }));
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-bold text-slate-900">Follow-ups</h1><p className="text-sm text-slate-500">Today, upcoming, and overdue follow-ups.</p></div>
    <FollowUpsClient items={mapped} todayStart={start.toISOString()} todayEnd={end.toISOString()} />
  </div>;
}
