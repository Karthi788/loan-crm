 "use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeFollowUpAction } from "@/server/services/followups.service";
import { formatIst } from "@/lib/time";

type Item = { id:string; dueAt:string; note:string|null; lead:{id:string; name:string; phone:string; status:string} };

export function FollowUpsClient({ items, todayStart, todayEnd }: { items: Item[]; todayStart: string; todayEnd: string }) {
  const router = useRouter();
  const [pending,start]=useTransition();
  const [msg,setMsg]=useState<string|null>(null);
  const s = new Date(todayStart).getTime();
  const e = new Date(todayEnd).getTime();
  const groups = useMemo(()=>{
    const overdue: Item[]=[]; const today: Item[]=[]; const upcoming: Item[]=[];
    for(const i of items){ const t=new Date(i.dueAt).getTime(); if(t<s) overdue.push(i); else if(t<=e) today.push(i); else upcoming.push(i); }
    return { overdue, today, upcoming };
  },[items,s,e]);
  function done(id:string){ start(async()=>{ const r=await completeFollowUpAction(id); if(r.ok){ setMsg("Follow-up marked done."); router.refresh(); } }); }
  const Section = ({title, rows}:{title:string; rows:Item[]}) => (
    <div className="rounded-xl border bg-white overflow-hidden">
      <div className="border-b px-4 py-3 font-semibold text-slate-900">{title} ({rows.length})</div>
      <div className="divide-y">
        {rows.map(f => <div key={f.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-medium text-slate-900">{f.lead.name} <span className="text-xs text-slate-500">({f.lead.status})</span></div>
            <div className="text-xs text-slate-500">{f.lead.phone} • Due {formatIst(f.dueAt)}</div>
            {f.note && <div className="text-xs text-slate-600 mt-1">{f.note}</div>}
          </div>
          <div className="flex gap-2">
            <a href={`tel:${f.lead.phone}`} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white">Call</a>
            <button disabled={pending} onClick={()=>done(f.id)} className="rounded-lg border px-3 py-2 text-xs font-medium hover:bg-slate-50 disabled:opacity-50">Mark done</button>
          </div>
        </div>)}
        {rows.length===0 && <div className="px-4 py-8 text-center text-sm text-slate-500">No items.</div>}
      </div>
    </div>
  );
  return <div className="space-y-4">
    {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
    <Section title="Overdue" rows={groups.overdue} />
    <Section title="Today" rows={groups.today} />
    <Section title="Upcoming" rows={groups.upcoming} />
  </div>;
}
