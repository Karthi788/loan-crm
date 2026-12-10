import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { istDayRange } from "@/lib/time";
import { FollowUpsAdminClient } from "@/components/admin/followups-admin-client";

export const dynamic = "force-dynamic";

export default async function MobileFollowUpsPage() {
  await requireRole("ADMIN");
  const { start, end } = istDayRange(new Date());
  const items = await db.followUp.findMany({
    where: {
      OR: [
        { status: "PENDING" },
        { status: "DONE", completedAt: { gte: start, lte: end } },
      ],
    },
    orderBy: { dueAt: "asc" },
    take: 500,
    include: {
      user: { select: { id: true, name: true } },
      lead: { select: { id: true, name: true, phone: true, status: true } },
    },
  });

  const mapped = items.map((f) => ({
    id: f.id,
    dueAt: f.dueAt.toISOString(),
    note: f.note,
    status: f.status,
    completedAt: f.completedAt ? f.completedAt.toISOString() : null,
    staff: f.user,
    lead: f.lead,
  }));

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Follow-ups</h1>
        <p className="text-xs text-slate-500">Overdue, today and upcoming by staff.</p>
      </div>
      <FollowUpsAdminClient items={mapped} todayStart={start.toISOString()} todayEnd={end.toISOString()} />
    </div>
  );
}
