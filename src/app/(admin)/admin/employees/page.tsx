import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { EmployeesClient } from "@/components/admin/employees-client";

export default async function EmployeesPage() {
  await requireRole("ADMIN");
  const users = await db.user.findMany({ orderBy: [{ role: "asc" }, { createdAt: "asc" }], select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employees & Access</h1>
        <p className="text-sm text-slate-500">Create staff/admin users, deactivate access, and reset passwords.</p>
      </div>
      <EmployeesClient users={users.map(u => ({...u, createdAt: u.createdAt.toISOString()}))} />
    </div>
  );
}
