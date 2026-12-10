import Link from "next/link";
import { requireRole } from "@/server/auth/guards";
export default async function Page(){
  await requireRole("ADMIN");
  const items = [
    ["Dashboard","/mobile/admin"],["Leads","/mobile/admin/leads"],["Distribution","/mobile/admin/distribution"],["Employees","/mobile/admin/employees"],["Targets","/mobile/admin/targets"],
    ["Customers","/mobile/admin/customers"],["Follow-ups","/mobile/admin/follow-ups"],["Documents","/mobile/admin/documents"],["Banks & Schemes","/mobile/admin/banks"],
    ["Applications","/mobile/admin/applications"],["Reports","/mobile/admin/reports"],["Desktop Admin","/admin/dashboard"]
  ];
  return <div className="space-y-3">
    <div><h1 className="text-lg font-bold text-slate-900">More</h1><p className="text-xs text-slate-500">All admin sections.</p></div>
    <div className="rounded-xl border bg-white divide-y">
      {items.map(([label,href])=> <Link key={href} href={href} className="flex items-center justify-between px-4 py-3 text-sm text-slate-800"><span>{label}</span><span className="text-slate-400">?</span></Link>)}
    </div>
  </div>;
}
