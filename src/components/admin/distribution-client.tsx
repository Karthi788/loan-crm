 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reassignUnworkedAction } from "@/server/services/distribution.service";

export function DistributionClient({ staff, unassignedCount, unworkedCount }: { staff: { id: string; name: string; email: string; activeLeadCount: number }[]; unassignedCount: number; unworkedCount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [count, setCount] = useState(String(Math.min(unassignedCount, 100) || 0));

  function runDistribute() {
    setErr(null); setMsg(null);
    start(async () => {
      // fetch unassigned lead IDs via a small server action endpoint workaround: we call autoDistribute by asking server to pick N unassigned.
      const res = await fetch("/api/distribution/unassigned?count=" + encodeURIComponent(count), { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) { setErr(data.error || "Failed"); return; }
      setMsg(`Distributed ${data.count} lead(s) across ${data.staffCount} staff.`);
      router.refresh();
    });
  }

  function runReassign() {
    setErr(null); setMsg(null);
    start(async () => {
      const res = await reassignUnworkedAction();
      if (!res.ok) { setErr(res.error); return; }
      setMsg(`Reassigned ${res.count} unworked lead(s) across ${res.staffCount} staff.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <div className="text-sm text-slate-500">Unassigned NEW leads</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{unassignedCount}</div>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <div className="text-sm text-slate-500">Unworked assigned leads</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{unworkedCount}</div>
          <button disabled={pending || unworkedCount===0} onClick={runReassign} className="mt-4 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">Reassign unworked</button>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <div className="text-sm text-slate-500">Auto-distribute unassigned</div>
          <div className="mt-3 flex gap-2">
            <input value={count} onChange={e=>setCount(e.target.value)} type="number" min={1} className="w-28 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={pending || unassignedCount===0} onClick={runDistribute} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{pending?"Working...":"Distribute equally"}</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">Distributes selected count of NEW unassigned leads round-robin across active staff.</p>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3">
          <h2 className="font-semibold text-slate-900">Active staff workload</h2>
          <p className="text-sm text-slate-500">Open (non-closed/converted) assigned leads per staff.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Staff</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Active assigned leads</th></tr></thead>
            <tbody className="divide-y">
              {staff.map(s => (
                <tr key={s.id}><td className="px-4 py-3 font-medium text-slate-900">{s.name}</td><td className="px-4 py-3 text-slate-600">{s.email}</td><td className="px-4 py-3">{s.activeLeadCount}</td></tr>
              ))}
              {staff.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-500">No active staff.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

