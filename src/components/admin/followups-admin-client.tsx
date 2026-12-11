"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeFollowUpAction } from "@/server/services/followups.service";
import { formatIst } from "@/lib/time";

type Item = {
  id: string;
  dueAt: string;
  note: string | null;
  status: string;
  completedAt: string | null;
  staff: { id: string; name: string };
  lead: { id: string; name: string; phone: string; status: string };
};

export function FollowUpsAdminClient({ items, todayStart, todayEnd }: { items: Item[]; todayStart: string; todayEnd: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [staffId, setStaffId] = useState("");

  const staffOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of items) map.set(i.staff.id, i.staff.name);
    return Array.from(map.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [items]);

  const filtered = useMemo(() => items.filter((i) => !staffId || i.staff.id === staffId), [items, staffId]);

  const groups = useMemo(() => {
    const s = new Date(todayStart).getTime();
    const e = new Date(todayEnd).getTime();
    const overdue: Item[] = [];
    const today: Item[] = [];
    const upcoming: Item[] = [];
    const completed: Item[] = [];
    for (const i of filtered) {
      if (i.status !== "PENDING") { completed.push(i); continue; }
      const t = new Date(i.dueAt).getTime();
      if (t < s) overdue.push(i);
      else if (t <= e) today.push(i);
      else upcoming.push(i);
    }
    return { overdue, today, upcoming, completed };
  }, [filtered, todayStart, todayEnd]);

  function done(id: string) {
    setMsg(null); setErr(null);
    start(async () => {
      const res = await completeFollowUpAction(id);
      if (!res.ok) setErr(res.error);
      else { setMsg("Follow-up marked done."); router.refresh(); }
    });
  }

  const Section = ({ title, rows, showActions }: { title: string; rows: Item[]; showActions: boolean }) => (
    <div className="overflow-hidden rounded-xl border bg-white">
      <div className="border-b px-4 py-3 font-semibold text-slate-900">{title} ({rows.length})</div>
      <div className="divide-y">
        {rows.map((f) => (
          <div key={f.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-slate-900">
                {f.lead.name} <span className="text-xs text-slate-500">({f.lead.status})</span>
              </div>
              <div className="text-xs text-slate-500">
                {f.lead.phone} • Due {formatIst(f.dueAt)} • {f.staff.name}
              </div>
              {f.note && <div className="mt-1 text-xs text-slate-600">{f.note}</div>}
            </div>
            <div className="flex gap-2">
              <a href={`tel:${f.lead.phone}`} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white">Call</a>
              {showActions && (
                <button disabled={pending} onClick={() => done(f.id)} className="rounded-lg border px-3 py-2 text-xs font-medium hover:bg-slate-50 disabled:opacity-50">
                  Mark done
                </button>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-slate-500">No items.</div>}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Filter by staff</label>
          <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
            <option value="">All staff</option>
            {staffOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="text-sm text-slate-500">
          {groups.overdue.length} overdue • {groups.today.length} today • {groups.upcoming.length} upcoming • {groups.completed.length} completed
        </div>
      </div>

      <Section title="Overdue" rows={groups.overdue} showActions />
      <Section title="Today" rows={groups.today} showActions />
      <Section title="Upcoming" rows={groups.upcoming} showActions />
      {groups.completed.length > 0 && <Section title="Recently completed" rows={groups.completed} showActions={false} />}
    </div>
  );
}
