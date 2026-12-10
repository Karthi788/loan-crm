import Link from "next/link";
import { requireRole } from "@/server/auth/guards";
import { logoutAction } from "@/server/auth/actions";
import { LayoutDashboard, Users, UserCog, Share2, Target, CalendarClock, FileCheck, Building2, Briefcase, BarChart3, LogOut, Phone } from "lucide-react";

const nav = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/distribution", label: "Distribution", icon: Share2 },
  { href: "/admin/employees", label: "Employees", icon: UserCog },
  { href: "/admin/targets", label: "Targets", icon: Target },
  { href: "/admin/customers", label: "Customers", icon: Phone },
  { href: "/admin/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/admin/documents", label: "Documents", icon: FileCheck },
  { href: "/admin/banks", label: "Banks & Schemes", icon: Building2 },
  { href: "/admin/applications", label: "Applications", icon: Briefcase },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
];

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("ADMIN");
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r bg-white lg:flex lg:flex-col">
        <div className="border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-bold text-white">L</div>
            <div><div className="text-sm font-bold text-slate-900">LoanFlow</div><div className="text-xs text-slate-500">Admin Portal</div></div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => { const Icon = item.icon; return (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
              <Icon className="h-4 w-4 text-slate-500" />{item.label}
            </Link>
          );})}
        </nav>
        <div className="border-t p-4">
          <div className="mb-3 text-xs text-slate-500"><div className="font-medium text-slate-700">{user.name}</div><div>{user.email}</div></div>
          <form action={logoutAction}><button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"><LogOut className="h-4 w-4"/>Sign out</button></form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/95 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white lg:hidden">L</div>
            <span className="text-sm font-semibold text-slate-900 lg:hidden">LoanFlow Admin</span>
            <span className="hidden text-sm text-slate-500 lg:block">Loan Sales & Call Centre CRM</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="/mobile/admin" className="hidden rounded-lg border px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex">Mobile UI</a>
            <div className="text-right hidden sm:block"><div className="text-sm font-medium text-slate-800">{user.name}</div><div className="text-xs text-slate-500">Admin</div></div>
            <form action={logoutAction} className="lg:hidden"><button className="rounded-lg border px-3 py-1.5 text-xs font-medium">Sign out</button></form>
          </div>
        </header>
        <div className="border-b bg-white px-4 py-2 lg:hidden overflow-x-auto">
          <div className="flex gap-2 min-w-max">{nav.map(i => <Link key={i.href} href={i.href} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">{i.label}</Link>)}</div>
        </div>
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

