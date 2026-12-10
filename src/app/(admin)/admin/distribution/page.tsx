import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { DistributionClient } from "@/components/admin/distribution-client";

export default async function DistributionPage() {
  await requireRole("ADMIN");
  const [staff, unassignedCount, unworkedCount, assignedCounts] = await Promise.all([
    db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
    db.lead.count({ where: { status: "NEW", currentAssigneeId: null } }),
    db.lead.count({ where: { status: "ASSIGNED", currentAssigneeId: { not: null }, callLogs: { none: {} } } }),
    db.lead.groupBy({ by: ["currentAssigneeId"], where: { currentAssigneeId: { not: null }, status: { notIn: ["CLOSED", "CONVERTED"] } }, _count: { _all: true } }),
  ]);
  const countMap = new Map(assignedCounts.map((c) => [c.currentAssigneeId, c._count._all]));
  const staffRows = staff.map((s) => ({ ...s, activeLeadCount: countMap.get(s.id) || 0 }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Lead Distribution</h1>
        <p className="text-sm text-slate-500">Assign leads manually or auto-distribute equally among active staff.</p>
      </div>
      <DistributionClient staff={staffRows} unassignedCount={unassignedCount} unworkedCount={unworkedCount} />
    </div>
  );
}
