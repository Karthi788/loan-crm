import { db } from "@/server/db";
import type { Prisma, LeadStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/guards";
import { LeadsClient } from "@/components/admin/leads-client";

export default async function AdminLeadsPage({ searchParams }: { searchParams: { q?: string; status?: string; page?: string } }) {
  await requireRole("ADMIN");
  const q = (searchParams.q || "").trim();
  const status = (searchParams.status || "").trim();
  const page = Math.max(1, Number(searchParams.page || "1"));
  const pageSize = 20;
  const where: Prisma.LeadWhereInput = {};
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { city: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }];
  const allowed = new Set(["NEW","ASSIGNED","CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"]);
  if (status && allowed.has(status)) where.status = status as LeadStatus;
  const [items, total, staff] = await Promise.all([
    db.lead.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { currentAssignee: { select: { id: true, name: true } } } }),
    db.lead.count({ where }),
    db.user.findMany({ where: { role: "STAFF", isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
        <p className="text-sm text-slate-500">Manage, import, assign, and track leads.</p>
      </div>
      <LeadsClient
        items={items.map((l) => ({ ...l, loanAmount: l.loanAmount ? Number(l.loanAmount) : null, createdAt: l.createdAt.toISOString() }))}
        total={total}
        page={page}
        pageSize={pageSize}
        q={q}
        status={status}
        staff={staff}
      />
    </div>
  );
}



