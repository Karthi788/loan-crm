import Link from "next/link";
import { requireRole } from "@/server/auth/guards";
import { logoutAction } from "@/server/auth/actions";
import { LayoutDashboard, PhoneCall, Star, CalendarClock, FileUp, Briefcase, BarChart3, LogOut } from "lucide-react";

const nav = [
  { href: "/staff/dashboard", label: "Today", icon: LayoutDashboard },
  { href: "/staff/leads", label: "My Leads", icon: PhoneCall },
  { href: "/staff/interested", label: "Interested", icon: Star },
  { href: "/staff/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/staff/documents", label: "Documents", icon: FileUp },
  { href: "/staff/applications", label: "Applications", icon: Briefcase },
  { href: "/staff/performance", label: "Performance", icon: BarChart3 },
];

export const dynamic = 'force-dynamic';

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("STAFF");
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white">L</div>
            <div><div className="text-sm font-bold text-slate-900">LoanFlow</div><div className="text-xs text-slate-500">Staff Portal</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block"><div className="text-sm font-medium text-slate-800">{user.name}</div><div className="text-xs text-slate-500">Staff</div></div>
            <form action={logoutAction}><button className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"><LogOut className="h-4 w-4"/><span className="hidden sm:inline">Sign out</span></button></form>
          </div>
        </div>
        <div className="border-t px-4 py-2 overflow-x-auto">
          <div className="mx-auto flex max-w-7xl gap-2 min-w-max">
            {nav.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"><Icon className="h-3.5 w-3.5"/>{item.label}</Link>; })}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 lg:p-6">{children}</main>
    </div>
  );
}
