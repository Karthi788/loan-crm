import { requireRole } from "@/server/auth/guards";
import { getCustomersForAdmin } from "@/server/services/customers.service";
import { CustomersClient } from "@/components/admin/customers-client";

export const dynamic = "force-dynamic";

export default async function MobileCustomersPage() {
  await requireRole("ADMIN");
  const customers = await getCustomersForAdmin(150);
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Customers</h1>
        <p className="text-xs text-slate-500">Contacts, calls, follow-ups and applications.</p>
      </div>
      <CustomersClient customers={customers} leadsPath="/mobile/admin/leads" />
    </div>
  );
}
