import { db } from "@/server/db";
import type { Prisma, LeadStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guards";
import { LeadsClient } from "@/components/admin/leads-client";

export const dynamic = "force-dynamic";

export default async function MobileLeadsPage({ searchParams }: { searchParams: { q?: string; status?: string; page?: string } }) {
  await requireRole("ADMIN");
  const q = (searchParams.q || "").trim();
  const status = (searchParams.status || "").trim();
  const page = Math.max(1, Number(searchParams.page || "1"));
  const pageSize = 10;

  const where: Prisma.LeadWhereInput = {};
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { city: { contains: q, mode: "insensitive" } }];
  const allowed = new Set(["NEW", "ASSIGNED", "CONTACTED", "INTERESTED", "NOT_INTERESTED", "FOLLOW_UP", "CONVERTED", "CLOSED"]);
  if (status && allowed.has(status)) where.status = status as LeadStatus;

  const [items, total, staff] = await Promise.all([
    db.lead.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { currentAssignee: { select: { id: true, name: true } } } }),
    db.lead.count({ where }),
    db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Leads</h1>
        <p className="text-xs text-slate-500">Search, import, assign and auto-distribute leads.</p>
      </div>
      <LeadsClient
        items={items.map((l) => ({ ...l, loanAmount: l.loanAmount ? Number(l.loanAmount) : null, createdAt: l.createdAt.toISOString() }))}
        total={total}
        page={page}
        pageSize={pageSize}
        q={q}
        status={status}
        staff={staff}
        basePath="/mobile/admin/leads"
      />
    </div>
  );
}
