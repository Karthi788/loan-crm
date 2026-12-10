import { db } from "@/server/db";
import { istDayRange } from "@/lib/time";

export async function getAdminDashboard() {
  const { start, end, key } = istDayRange(new Date());
  const todayDate = new Date(`${key}T00:00:00.000Z`);

  const [callsToday, targets, interestedLeads, pendingFollowUps, overdueFollowUps, appsByStatus, approvedAgg, disbursedAgg, staff] = await Promise.all([
    db.callLog.count({ where: { calledAt: { gte: start, lte: end } } }),
    db.dailyTarget.aggregate({ where: { date: todayDate }, _sum: { targetCount: true } }),
    db.lead.count({ where: { status: "INTERESTED" } }),
    db.followUp.count({ where: { status: "PENDING", dueAt: { gte: start, lte: end } } }),
    db.followUp.count({ where: { status: "PENDING", dueAt: { lt: start } } }),
    db.loanApplication.groupBy({ by: ["status"], _count: { _all: true } }),
    db.loanApplication.aggregate({ where: { status: { in: ["APPROVED", "DISBURSED", "CLOSED"] }, approvedAmount: { not: null } }, _sum: { approvedAmount: true } }),
    db.loanApplication.aggregate({ where: { status: { in: ["DISBURSED", "CLOSED"] }, disbursedAmount: { not: null } }, _sum: { disbursedAmount: true } }),
    db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true, name: true } }),
  ]);

  const callsByStaff = await db.callLog.groupBy({ by: ["userId"], where: { calledAt: { gte: start, lte: end } }, _count: { _all: true } });
  const convByStaff = await db.lead.groupBy({ by: ["currentAssigneeId"], where: { status: "CONVERTED", currentAssigneeId: { not: null } }, _count: { _all: true } });
  const callMap = new Map(callsByStaff.map(c => [c.userId, c._count._all]));
  const convMap = new Map(convByStaff.map(c => [c.currentAssigneeId as string, c._count._all]));

  const leaderboard = staff.map(s => ({ name: s.name, callsToday: callMap.get(s.id) || 0, conversions: convMap.get(s.id) || 0 }))
    .sort((a,b)=> b.callsToday - a.callsToday || b.conversions - a.conversions).slice(0, 10);

  const stageMap: Record<string, number> = {};
  for (const row of appsByStatus) stageMap[row.status] = row._count._all;

  return {
    callsToday,
    targetToday: targets._sum.targetCount ?? (staff.length * 100),
    interestedLeads,
    pendingFollowUps,
    overdueFollowUps,
    stageMap,
    approvedAmount: Number(approvedAgg._sum.approvedAmount ?? 0),
    disbursedAmount: Number(disbursedAgg._sum.disbursedAmount ?? 0),
    leaderboard,
  };
}
