 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createEmployeeAction, toggleUserActiveAction, resetPasswordAction } from "@/server/services/users.service";
import { formatIst } from "@/lib/time";

type U = { id: string; name: string; email: string; phone: string | null; role: "ADMIN"|"STAFF"; isActive: boolean; createdAt: string };

export function EmployeesClient({ users }: { users: U[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string|null>(null);
  const [err, setErr] = useState<string|null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPass, setNewPass] = useState("");

  function create(formData: FormData) {
    setErr(null); setMsg(null);
    start(async () => {
      const res = await createEmployeeAction(formData);
      if (!res.ok) { setErr(res.error); return; }
      setMsg("User created."); router.refresh();
      (document.getElementById("create-user-form") as HTMLFormElement | null)?.reset();
    });
  }
  function toggle(id: string, isActive: boolean) {
    if (!confirm(isActive ? "Activate this user?" : "Deactivate this user? They will lose access immediately.")) return;
    setErr(null); setMsg(null);
    start(async () => { const res = await toggleUserActiveAction(id, isActive); if (!res.ok) setErr(res.error); else { setMsg("Updated."); router.refresh(); } });
  }
  function doReset() {
    if (!resetId) return;
    setErr(null); setMsg(null);
    start(async () => { const res = await resetPasswordAction(resetId, newPass); if (!res.ok) setErr(res.error); else { setMsg("Password reset. User sessions invalidated."); setResetId(null); setNewPass(""); router.refresh(); } });
  }

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <form id="create-user-form" action={create} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div><label className="mb-1 block text-xs font-medium">Name</label><input name="name" required className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
        <div><label className="mb-1 block text-xs font-medium">Email</label><input name="email" type="email" required className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
        <div><label className="mb-1 block text-xs font-medium">Phone</label><input name="phone" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
        <div><label className="mb-1 block text-xs font-medium">Password</label><input name="password" type="password" required minLength={6} className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
        <div><label className="mb-1 block text-xs font-medium">Role</label><select name="role" className="w-full rounded-lg border px-3 py-2 text-sm"><option value="STAFF">STAFF</option><option value="ADMIN">ADMIN</option></select></div>
        <div className="sm:col-span-2 lg:col-span-5"><button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{pending?"Saving...":"Create User"}</button></div>
      </form>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Name</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th><th className="px-3 py-3">Actions</th></tr></thead>
          <tbody className="divide-y">
            {users.map(u => (
              <tr key={u.id}>
                <td className="px-3 py-3 font-medium text-slate-900">{u.name}<div className="text-xs text-slate-500">{u.phone || ""}</div></td>
                <td className="px-3 py-3 text-slate-600">{u.email}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${u.role==="ADMIN"?"bg-violet-100 text-violet-700":"bg-blue-100 text-blue-700"}`}>{u.role}</span></td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${u.isActive?"bg-emerald-100 text-emerald-700":"bg-rose-100 text-rose-700"}`}>{u.isActive?"Active":"Inactive"}</span></td>
                <td className="px-3 py-3 text-slate-500">{formatIst(u.createdAt, "dd MMM yyyy")}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button disabled={pending} onClick={()=>toggle(u.id, !u.isActive)} className="rounded-lg border px-2.5 py-1.5 text-xs hover:bg-slate-50 disabled:opacity-50">{u.isActive?"Deactivate":"Activate"}</button>
                    <button disabled={pending} onClick={()=>{ setResetId(u.id); setNewPass(""); }} className="rounded-lg border px-2.5 py-1.5 text-xs hover:bg-slate-50 disabled:opacity-50">Reset Password</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-900">Reset Password</h3>
            <p className="mt-1 text-sm text-slate-500">This will invalidate existing sessions for the user.</p>
            <input type="password" value={newPass} onChange={e=>setNewPass(e.target.value)} placeholder="New password (min 6 chars)" className="mt-4 w-full rounded-lg border px-3 py-2 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={()=>setResetId(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
              <button disabled={pending} onClick={doReset} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60">Reset</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
