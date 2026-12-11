 "use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createApplicationAction } from "@/server/services/applications.service";
import { formatIst } from "@/lib/time";
import { formatINR } from "@/lib/utils";

type App = { id:string; referenceNumber:string|null; status:string; requestedAmount:number; approvedAmount:number|null; disbursedAmount:number|null; rejectionReason:string|null; createdAt:string; lead:{id:string;name:string;phone:string}; bankName:string; schemeName:string; requiredDocuments:string[]; docs:{id:string;type:string;status:string;fileName:string}[]; history:{id:string;fromStatus:string|null;toStatus:string;changedAt:string;by:string;note:string|null}[] };
type Lead = { id:string; name:string; phone:string };
type Bank = { id:string; name:string };
type Scheme = { id:string; name:string; bankId:string; requiredDocuments:string[]; minAmount:number; maxAmount:number };

export function StaffApplicationsClient({ apps, leads, banks, schemes }: { apps: App[]; leads: Lead[]; banks: Bank[]; schemes: Scheme[] }) {
  const router=useRouter();
  const [pending,start]=useTransition();
  const [msg,setMsg]=useState<string|null>(null); const [err,setErr]=useState<string|null>(null);
  const [openId,setOpenId]=useState<string|null>(null);
  const [bankId,setBankId]=useState(banks[0]?.id||"");
  const filteredSchemes = useMemo(()=>schemes.filter(s=>s.bankId===bankId),[schemes,bankId]);

  function create(fd:FormData){ setMsg(null); setErr(null); start(async()=>{ const r=await createApplicationAction(fd); if(!r.ok) setErr(r.error); else { setMsg("Application created."); router.refresh(); } }); }

  return <div className="space-y-4">
    {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
    {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

    <form action={create} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="lg:col-span-2"><label className="mb-1 block text-xs font-medium">Lead</label><select name="leadId" required className="w-full rounded-lg border px-3 py-2 text-sm"><option value="">Select lead</option>{leads.map(l=><option key={l.id} value={l.id}>{l.name} ({l.phone})</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">Bank</label><select name="bankId" value={bankId} onChange={e=>setBankId(e.target.value)} required className="w-full rounded-lg border px-3 py-2 text-sm">{banks.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">Scheme</label><select name="schemeId" required className="w-full rounded-lg border px-3 py-2 text-sm"><option value="">Select scheme</option>{filteredSchemes.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">Requested Amount</label><input name="requestedAmount" type="number" required className="w-full rounded-lg border px-3 py-2 text-sm" /></div>
      <div className="sm:col-span-2 lg:col-span-5"><button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">Create Application</button></div>
    </form>

    <div className="space-y-3">
      {apps.map(a => {
        const verified = new Set(a.docs.filter(d=>d.status==="VERIFIED").map(d=>d.type));
        const missing = a.requiredDocuments.filter(t=>!verified.has(t));
        return <div key={a.id} className="rounded-xl border bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{a.lead.name}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium">{a.status}</span></div>
              <div className="mt-1 text-sm text-slate-600">{a.bankName} • {a.schemeName} • {formatINR(a.requestedAmount)}</div>
              {missing.length>0 && <div className="mt-1 text-xs text-amber-700">Missing verified docs: {missing.join(", ")}</div>}
              {a.rejectionReason && <div className="mt-1 text-xs text-rose-700">Reason: {a.rejectionReason}</div>}
            </div>
            <button onClick={()=>setOpenId(openId===a.id?null:a.id)} className="rounded-lg border px-3 py-1.5 text-xs hover:bg-slate-50">{openId===a.id?"Hide":"Details"}</button>
          </div>
          {openId===a.id && <div className="mt-4 grid gap-4 lg:grid-cols-2 border-t pt-4">
            <div><h4 className="text-sm font-semibold mb-2">Documents</h4><div className="space-y-2">{a.docs.map(d=><div key={d.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"><span>{d.type}</span><span className="font-medium">{d.status}</span></div>)}{a.docs.length===0 && <div className="text-xs text-slate-500">No documents uploaded.</div>}</div></div>
            <div><h4 className="text-sm font-semibold mb-2">Status history</h4><div className="space-y-2">{a.history.map(h=><div key={h.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs"><div className="font-medium">{h.fromStatus ? `${h.fromStatus} → `:""}{h.toStatus}</div><div className="text-slate-500">{h.by} • {formatIst(h.changedAt)}</div></div>)}</div></div>
          </div>}
        </div>;
      })}
      {apps.length===0 && <div className="rounded-xl border bg-white px-4 py-10 text-center text-sm text-slate-500">No applications yet.</div>}
    </div>
  </div>;
}
