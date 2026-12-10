import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { EmployeesClient } from "@/components/admin/employees-client";

export const dynamic = "force-dynamic";

export default async function MobileEmployeesPage() {
  await requireRole("ADMIN");
  const users = await db.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  });
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Employees</h1>
        <p className="text-xs text-slate-500">Create users, deactivate access and reset passwords.</p>
      </div>
      <EmployeesClient users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
    </div>
  );
}
