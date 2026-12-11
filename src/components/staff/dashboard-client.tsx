 "use client";
import { useState, useTransition } from "react";
import { logCallAction } from "@/server/services/calls.service";
import { formatIst } from "@/lib/time";
import { formatINR } from "@/lib/utils";

type Lead = { id: string; name: string; phone: string; city: string | null; source: string | null; status: string; loanAmount: number | null; notes: string | null; nextFollowUp: string | null };

export function StaffDashboardClient({ initialLeads, initialCallsToday, targetCount }: { initialLeads: Lead[]; initialCallsToday: number; targetCount: number }) {
  const [leads, setLeads] = useState(initialLeads);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [callsToday, setCallsToday] = useState(initialCallsToday);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [outcome, setOutcome] = useState("CONNECTED");
  const [remarks, setRemarks] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [nextStatus, setNextStatus] = useState("");

  const current = leads[currentIndex] ?? null;
  const progress = Math.min(100, Math.round((callsToday / Math.max(1, targetCount)) * 100));

  function moveToNext(nextLeadId?: string | null) {
    if (nextLeadId) {
      const idx = leads.findIndex(l => l.id === nextLeadId);
      if (idx >= 0) { setCurrentIndex(idx); return; }
    }
    setCurrentIndex(i => Math.min(i + 1, Math.max(0, leads.length - 1)));
  }

  function submit() {
    if (!current) return;
    setErr(null); setMsg(null);
    start(async () => {
      const res = await logCallAction({ leadId: current.id, outcome: outcome as "CONNECTED"|"NO_ANSWER"|"BUSY"|"SWITCHED_OFF"|"WRONG_NUMBER"|"CALLBACK", remarks, followUpDate, nextStatus });
      if (!res.ok) { setErr(res.error); return; }
      setCallsToday(res.todayCount);
      setMsg(`Call saved. Lead status: ${res.newStatus}.`);
      setRemarks(""); setFollowUpDate(""); setNextStatus("");
      // remove/update current lead locally
      setLeads(prev => prev.map(l => l.id === current.id ? { ...l, status: res.newStatus } : l).filter(l => !["CONVERTED","CLOSED","NOT_INTERESTED"].includes(l.status) || l.id === current.id));
      moveToNext(res.nextLeadId);
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Lead queue</h2>
            <p className="text-xs text-slate-500">Click a lead to load it into the call panel.</p>
          </div>
          <div className="text-xs text-slate-500">{currentIndex + 1} / {leads.length}</div>
        </div>
        <div className="max-h-[560px] overflow-auto divide-y">
          {leads.map((l, idx) => (
            <button key={l.id} onClick={() => setCurrentIndex(idx)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${idx===currentIndex?"bg-slate-50":""}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-900">{l.name}</div>
                  <div className="text-xs text-slate-500">{l.phone} {l.city ? `• ${l.city}` : ""} {l.source ? `• ${l.source}` : ""}</div>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-700">{l.status}</span>
              </div>
              {l.nextFollowUp && <div className="mt-1 text-xs text-amber-700">Follow-up: {formatIst(l.nextFollowUp)}</div>}
            </button>
          ))}
          {leads.length === 0 && <div className="px-4 py-10 text-center text-sm text-slate-500">No assigned leads in your queue.</div>}
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Call panel</h2>
            <p className="text-xs text-slate-500">Log outcome and move to next lead.</p>
          </div>
          <div className="text-xs text-slate-500">Progress {progress}%</div>
        </div>

        {current ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-slate-900">{current.name}</div>
                  <div className="text-sm text-slate-600">{current.phone} {current.city ? `• ${current.city}` : ""}</div>
                  <div className="mt-1 text-xs text-slate-500">Status: {current.status} {current.loanAmount ? `• Loan ${formatINR(current.loanAmount)}` : ""}</div>
                </div>
                <a href={`tel:${current.phone}`} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Tap to Call</a>
              </div>
              {current.notes && <div className="mt-2 text-sm text-slate-600">Notes: {current.notes}</div>}
            </div>

            {msg && <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</div>}
            {err && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}

            <div className="grid gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Outcome</label>
                <select value={outcome} onChange={e=>setOutcome(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
                  {["CONNECTED","NO_ANSWER","BUSY","SWITCHED_OFF","WRONG_NUMBER","CALLBACK"].map(o=><option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Lead status (optional)</label>
                <select value={nextStatus} onChange={e=>setNextStatus(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
                  <option value="">Auto (recommended)</option>
                  {["CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"].map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Follow-up date/time (optional)</label>
                <input type="datetime-local" value={followUpDate} onChange={e=>setFollowUpDate(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
                <textarea value={remarks} onChange={e=>setRemarks(e.target.value)} rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="What happened on the call?" />
              </div>
              <div className="flex gap-2">
                <button disabled={pending} onClick={submit} className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">{pending?"Saving...":"Save Call & Next"}</button>
                <button disabled={pending} onClick={()=>moveToNext()} className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-slate-50">Skip</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-slate-500">Select a lead from the queue.</div>
        )}
      </div>
    </div>
  );
}

