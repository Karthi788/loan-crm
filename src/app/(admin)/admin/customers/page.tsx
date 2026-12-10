import { requireRole } from "@/server/auth/guards";
import { getCustomersForAdmin } from "@/server/services/customers.service";
import { CustomersClient } from "@/components/admin/customers-client";

export default async function CustomersPage() {
  await requireRole("ADMIN");
  const customers = await getCustomersForAdmin(300);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
        <p className="text-sm text-slate-500">Contact details, call history, follow-ups, applications and documents for every lead in one place.</p>
      </div>
      <CustomersClient customers={customers} />
    </div>
  );
}
