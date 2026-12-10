"use client";
import { useFormState, useFormStatus } from "react-dom";
import { loginAction, type ActionResult } from "@/server/auth/actions";

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">{pending ? "Signing in..." : "Sign in"}</button>;
}

export default function LoginPage() {
  const [state, formAction] = useFormState<ActionResult | null, FormData>(loginAction, null);
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-6">
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white font-bold">L</div>
          <h1 className="text-2xl font-bold text-slate-900">LoanFlow CRM</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage leads, calls, and applications.</p>
        </div>
        <form action={formAction} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input name="email" type="email" required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500" placeholder="admin@demo.com" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input name="password" type="password" required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500" placeholder="••••••••" />
          </div>
          {state && !state.ok && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
          <Submit />
        </form>
        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Demo credentials</p>
          <p>Admin: admin@demo.com / Admin@123</p>
          <p>Staff: staff1@demo.com / Staff@123</p>
        </div>
      </div>
    </main>
  );
}
