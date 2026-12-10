"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertTargetAction, bulkUpsertTargetsAction } from "@/server/services/targets.service";
import { DEFAULT_TARGET } from "@/lib/constants";

type Staff = { id: string; name: string; email: string; isActive: boolean };

export function TargetsClient({
  staff,
  dateKey,
  targets,
  basePath,
}: {
  staff: Staff[];
  dateKey: string;
  targets: Record<string, number>;
  basePath: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>(
    () => Object.fromEntries(staff.map((s) => [s.id, String(targets[s.id] ?? DEFAULT_TARGET)])),
  );
  const [bulk, setBulk] = useState(String(DEFAULT_TARGET));

  const total = staff.reduce((sum, s) => sum + (Number(values[s.id]) || 0), 0);
  const activeIds = staff.filter((s) => s.isActive).map((s) => s.id);

  function changeDate(next: string) {
    if (!next) return;
    router.push(`${basePath}?date=${next}`);
  }

  function saveRow(staffId: string) {
    setMsg(null); setErr(null);
    start(async () => {
      const fd = new FormData();
      fd.set("userId", staffId);
      fd.set("date", dateKey);
      fd.set("targetCount", values[staffId] || "0");
      const res = await upsertTargetAction(fd);
      if (!res.ok) setErr(res.error);
      else { setMsg("Target saved."); router.refresh(); }
    });
  }

  function applyAll() {
    setMsg(null); setErr(null);
    start(async () => {
      const count = Number(bulk);
      const res = await bulkUpsertTargetsAction(activeIds, dateKey, count);
      if (!res.ok) setErr(res.error);
      else {
        setValues((prev) => {
          const next = { ...prev };
          for (const id of activeIds) next[id] = String(count);
          return next;
        });
        setMsg(`Applied target ${count} to ${res.count} active staff.`);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Target date (IST)</label>
          <input type="date" value={dateKey} onChange={(e) => changeDate(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Set all active staff to</label>
            <input type="number" min={0} max={500} value={bulk} onChange={(e) => setBulk(e.target.value)} className="w-28 rounded-lg border px-3 py-2 text-sm" />
          </div>
          <button disabled={pending || activeIds.length === 0} onClick={applyAll} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            Apply to all
          </button>
        </div>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h2 className="font-semibold text-slate-900">Daily call targets</h2>
            <p className="text-sm text-slate-500">Per-staff target for {dateKey}. New staff default to {DEFAULT_TARGET} calls.</p>
          </div>
          <div className="text-right text-sm">
            <div className="text-slate-500">Combined target</div>
            <div className="text-lg font-bold text-slate-900">{total}</div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {s.name}
                    <div className="text-xs text-slate-500">{s.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${s.isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={values[s.id] ?? ""}
                      onChange={(e) => setValues((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      className="w-24 rounded-lg border px-2 py-1.5 text-sm"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button disabled={pending} onClick={() => saveRow(s.id)} className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-50">
                      Save
                    </button>
                  </td>
                </tr>
              ))}
              {staff.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No staff found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
