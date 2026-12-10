import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { istDateKey } from "@/lib/time";
import { TargetsClient } from "@/components/admin/targets-client";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function MobileTargetsPage({ searchParams }: { searchParams: { date?: string } }) {
  await requireRole("ADMIN");
  const dateKey = DATE_RE.test(searchParams.date || "") ? (searchParams.date as string) : istDateKey();
  const dateOnly = new Date(`${dateKey}T00:00:00.000Z`);

  const [staff, rows] = await Promise.all([
    db.user.findMany({
      where: { role: "STAFF" },
      select: { id: true, name: true, email: true, isActive: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    db.dailyTarget.findMany({ where: { date: dateOnly }, select: { userId: true, targetCount: true } }),
  ]);

  const targets = Object.fromEntries(rows.map((r) => [r.userId, r.targetCount]));

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Targets</h1>
        <p className="text-xs text-slate-500">Set daily call targets per staff.</p>
      </div>
      <TargetsClient staff={staff} dateKey={dateKey} targets={targets} basePath="/mobile/admin/targets" />
    </div>
  );
}
