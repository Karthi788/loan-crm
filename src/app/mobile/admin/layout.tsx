import Link from "next/link";
import { requireRole } from "@/server/auth/guards";
import { logoutAction } from "@/server/auth/actions";
import { LayoutDashboard, Users, Share2, FileCheck, Briefcase, MoreHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

const nav = [
  { href: "/mobile/admin", label: "Home", icon: LayoutDashboard },
  { href: "/mobile/admin/leads", label: "Leads", icon: Users },
  { href: "/mobile/admin/distribution", label: "Assign", icon: Share2 },
  { href: "/mobile/admin/documents", label: "Docs", icon: FileCheck },
  { href: "/mobile/admin/applications", label: "Apps", icon: Briefcase },
];

export default async function MobileAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("ADMIN");
  return (
    <div className="min-h-screen bg-slate-200 py-0 sm:py-6">
      <div className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col bg-slate-50 shadow-2xl sm:min-h-[844px] sm:rounded-[28px] sm:border sm:border-slate-300 overflow-hidden relative">
        <header className="sticky top-0 z-20 border-b bg-white px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">L</div>
              <div>
                <div className="text-sm font-bold text-slate-900">LoanFlow</div>
                <div className="text-[11px] text-slate-500">Mobile Admin</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/admin/dashboard" className="rounded-md border px-2 py-1 text-[11px] text-slate-600">Desktop</Link>
              <form action={logoutAction}><button className="rounded-md border px-2 py-1 text-[11px]">Out</button></form>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 truncate">{user.name}</div>
        </header>

        <main className="flex-1 overflow-y-auto px-3 py-3 pb-24">{children}</main>

        <nav className="absolute bottom-0 left-0 right-0 z-20 border-t bg-white px-2 py-2">
          <div className="grid grid-cols-6 gap-1">
            {nav.map((item) => { const Icon=item.icon; return (
              <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] text-slate-600 hover:bg-slate-50">
                <Icon className="h-4 w-4" /><span>{item.label}</span>
              </Link>
            );})}
            <Link href="/mobile/admin/more" className="flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] text-slate-600 hover:bg-slate-50">
              <MoreHorizontal className="h-4 w-4" /><span>More</span>
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
