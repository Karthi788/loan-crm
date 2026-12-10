import { db } from "@/server/db";
import { IST, istAddDays, istDateKey, istDayRange } from "@/lib/time";
import { formatInTimeZone } from "date-fns-tz";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function resolveRange(from?: string, to?: string) {
  const toKey = DATE_RE.test(to || "") ? (to as string) : istDateKey();
  const fromKey = DATE_RE.test(from || "") ? (from as string) : istDateKey(istAddDays(new Date(), -29));
  const start = istDayRange(fromKey).start;
  const end = istDayRange(toKey).end;
  return { fromKey, toKey, start, end };
}

export type ReportsData = Awaited<ReturnType<typeof getReports>>;

export async function getReports(from?: string, to?: string) {
  const { fromKey, toKey, start, end } = resolveRange(from, to);
  const inRange = { gte: start, lte: end };

  const [
    leadStatusGroups,
    leadCreatedGroups,
    calls,
    appsByStatus,
    appCreatedCount,
    approvedAgg,
    disbursedAgg,
    followPending,
    followToday,
    followOverdue,
    followDone,
    staff,
    convGroups,
    appOwnerGroups,
  ] = await Promise.all([
    db.lead.groupBy({ by: ["status"], _count: { _all: true } }),
    db.lead.groupBy({ by: ["status"], where: { createdAt: inRange }, _count: { _all: true } }),
    db.callLog.findMany({ where: { calledAt: inRange }, select: { calledAt: true, outcome: true, userId: true } }),
    db.loanApplication.groupBy({ by: ["status"], where: { createdAt: inRange }, _count: { _all: true } }),
    db.loanApplication.count({ where: { createdAt: inRange } }),
    db.loanApplication.aggregate({
      where: { status: { in: ["APPROVED", "DISBURSED", "CLOSED"] }, approvedAt: inRange },
      _sum: { approvedAmount: true },
    }),
    db.loanApplication.aggregate({
      where: { status: { in: ["DISBURSED", "CLOSED"] }, disbursedAt: inRange },
      _sum: { disbursedAmount: true },
    }),
    db.followUp.count({ where: { status: "PENDING" } }),
    db.followUp.count({ where: { status: "PENDING", dueAt: inRange } }),
    db.followUp.count({ where: { status: "PENDING", dueAt: { lt: start } } }),
    db.followUp.count({ where: { status: "DONE", completedAt: inRange } }),
    db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.lead.groupBy({
      by: ["currentAssigneeId"],
      where: { status: "CONVERTED", currentAssigneeId: { not: null }, updatedAt: inRange },
      _count: { _all: true },
    }),
    db.loanApplication.groupBy({ by: ["assignedToId"], where: { createdAt: inRange }, _count: { _all: true } }),
  ]);

  const leadStatusMap: Record<string, number> = {};
  for (const row of leadStatusGroups) leadStatusMap[row.status] = row._count._all;
  const leadCreatedMap: Record<string, number> = {};
  for (const row of leadCreatedGroups) leadCreatedMap[row.status] = row._count._all;

  const callsByOutcome: Record<string, number> = {};
  const callsByDay = new Map<string, number>();
  const callsByStaff = new Map<string, number>();
  for (const call of calls) {
    callsByOutcome[call.outcome] = (callsByOutcome[call.outcome] || 0) + 1;
    const day = formatInTimeZone(call.calledAt, IST, "yyyy-MM-dd");
    callsByDay.set(day, (callsByDay.get(day) || 0) + 1);
    callsByStaff.set(call.userId, (callsByStaff.get(call.userId) || 0) + 1);
  }

  const daily: { day: string; calls: number }[] = [];
  const cursor = new Date(start);
  let guard = 0;
  while (cursor <= end && guard < 130) {
    const day = formatInTimeZone(cursor, IST, "yyyy-MM-dd");
    daily.push({ day: day.slice(5), calls: callsByDay.get(day) || 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }

  const appStatusMap: Record<string, number> = {};
  for (const row of appsByStatus) appStatusMap[row.status] = row._count._all;

  const convMap = new Map<string, number>();
  for (const row of convGroups) if (row.currentAssigneeId) convMap.set(row.currentAssigneeId, row._count._all);
  const appOwnerMap = new Map<string, number>();
  for (const row of appOwnerGroups) appOwnerMap.set(row.assignedToId, row._count._all);

  const staffRows = staff
    .map((s) => ({
      id: s.id,
      name: s.name,
      calls: callsByStaff.get(s.id) || 0,
      conversions: convMap.get(s.id) || 0,
      applications: appOwnerMap.get(s.id) || 0,
    }))
    .sort((a, b) => b.calls - a.calls || b.conversions - a.conversions);

  const totalLeadsCreated = Object.values(leadCreatedMap).reduce((a, b) => a + b, 0);
  const convertedInRange = convGroups.reduce((sum, row) => sum + row._count._all, 0);

  return {
    range: { fromKey, toKey },
    leads: {
      total: Object.values(leadStatusMap).reduce((a, b) => a + b, 0),
      createdInRange: totalLeadsCreated,
      createdByStatus: leadCreatedMap,
      byStatus: leadStatusMap,
      convertedInRange,
    },
    calls: {
      total: calls.length,
      byOutcome: callsByOutcome,
      daily,
      byStaff: staffRows.map((s) => ({ name: s.name, calls: s.calls })),
    },
    applications: {
      createdInRange: appCreatedCount,
      byStatus: appStatusMap,
      approvedAmount: Number(approvedAgg._sum.approvedAmount ?? 0),
      disbursedAmount: Number(disbursedAgg._sum.disbursedAmount ?? 0),
    },
    followUps: {
      pending: followPending,
      today: followToday,
      overdue: followOverdue,
      completedInRange: followDone,
    },
    staff: staffRows,
  };
}

export type ExportType = "leads" | "calls" | "applications" | "followups" | "staff";

function fmt(date: Date | null | undefined) {
  if (!date) return "";
  return formatInTimeZone(date, IST, "yyyy-MM-dd HH:mm");
}

export async function getExportTable(type: ExportType, from?: string, to?: string) {
  const { fromKey, toKey, start, end } = resolveRange(from, to);
  const inRange = { gte: start, lte: end };

  switch (type) {
    case "leads": {
      const rows = await db.lead.findMany({
        where: { createdAt: inRange },
        orderBy: { createdAt: "desc" },
        include: { currentAssignee: { select: { name: true } } },
        take: 20000,
      });
      return {
        headers: ["ID", "Name", "Phone", "Email", "City", "Source", "Status", "Assignee", "Loan Amount", "Created (IST)"],
        rows: rows.map((l) => [
          l.id, l.name, l.phone, l.email ?? "", l.city ?? "", l.source ?? "", l.status,
          l.currentAssignee?.name ?? "", l.loanAmount != null ? Number(l.loanAmount) : "", fmt(l.createdAt),
        ]),
        filename: `leads_${fromKey}_${toKey}.csv`,
      };
    }
    case "calls": {
      const rows = await db.callLog.findMany({
        where: { calledAt: inRange },
        orderBy: { calledAt: "desc" },
        include: { lead: { select: { name: true, phone: true } }, user: { select: { name: true } } },
        take: 50000,
      });
      return {
        headers: ["Called At (IST)", "Lead", "Phone", "Staff", "Outcome", "Remarks", "Follow-up (IST)"],
        rows: rows.map((c) => [
          fmt(c.calledAt), c.lead.name, c.lead.phone, c.user.name, c.outcome, (c.remarks ?? "").replace(/\s+/g, " "), fmt(c.followUpDate),
        ]),
        filename: `calls_${fromKey}_${toKey}.csv`,
      };
    }
    case "applications": {
      const rows = await db.loanApplication.findMany({
        where: { createdAt: inRange },
        orderBy: { createdAt: "desc" },
        include: {
          lead: { select: { name: true, phone: true } },
          bank: { select: { name: true } },
          scheme: { select: { name: true } },
          assignedTo: { select: { name: true } },
        },
        take: 20000,
      });
      return {
        headers: ["Reference", "Lead", "Phone", "Bank", "Scheme", "Status", "Requested", "Approved", "Disbursed", "Owner", "Created (IST)"],
        rows: rows.map((a) => [
          a.referenceNumber ?? a.id, a.lead.name, a.lead.phone, a.bank.name, a.scheme.name, a.status,
          Number(a.requestedAmount), a.approvedAmount != null ? Number(a.approvedAmount) : "",
          a.disbursedAmount != null ? Number(a.disbursedAmount) : "", a.assignedTo.name, fmt(a.createdAt),
        ]),
        filename: `applications_${fromKey}_${toKey}.csv`,
      };
    }
    case "followups": {
      const rows = await db.followUp.findMany({
        where: { dueAt: inRange },
        orderBy: { dueAt: "asc" },
        include: { lead: { select: { name: true, phone: true } }, user: { select: { name: true } } },
        take: 50000,
      });
      return {
        headers: ["Due At (IST)", "Lead", "Phone", "Staff", "Status", "Note", "Completed (IST)"],
        rows: rows.map((f) => [
          fmt(f.dueAt), f.lead.name, f.lead.phone, f.user.name, f.status, (f.note ?? "").replace(/\s+/g, " "), fmt(f.completedAt),
        ]),
        filename: `followups_${fromKey}_${toKey}.csv`,
      };
    }
    case "staff": {
      const data = await getReports(fromKey, toKey);
      return {
        headers: ["Staff", "Calls", "Conversions", "Applications"],
        rows: data.staff.map((s) => [s.name, s.calls, s.conversions, s.applications]),
        filename: `staff_performance_${fromKey}_${toKey}.csv`,
      };
    }
    default:
      throw new Error("Unknown export type");
  }
}

function escapeCell(value: string | number | null | undefined) {
  const s = value == null ? "" : String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]) {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}
