 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadDocumentAction } from "@/server/services/documents.service";

type Lead={id:string;name:string;phone:string};
type App={id:string;label:string;leadId:string};
type Doc={id:string;leadName:string;type:string;fileName:string;status:string;rejectionReason:string|null;applicationRef:string;createdAt:string};
const DOC_TYPES=["PAN","AADHAAR","SALARY_SLIP","BANK_STATEMENT","PHOTO","ADDRESS_PROOF","ITR","OTHER"];

export function StaffDocumentsClient({ leads, applications, docs }: { leads: Lead[]; applications: App[]; docs: Doc[] }) {
  const router=useRouter();
  const [pending,start]=useTransition();
  const [msg,setMsg]=useState<string|null>(null); const [err,setErr]=useState<string|null>(null);
  const [leadId,setLeadId]=useState(leads[0]?.id||"");
  const filteredApps = applications.filter(a=>a.leadId===leadId);

  function upload(fd:FormData){ setMsg(null); setErr(null); start(async()=>{ const r=await uploadDocumentAction(fd); if(!r.ok) setErr(r.error); else { setMsg("Document uploaded."); router.refresh(); (document.getElementById("doc-upload-form") as HTMLFormElement|null)?.reset(); } }); }
  async function openDoc(id:string){ const r=await fetch(`/api/documents/${id}/signed-url`); const d=await r.json(); if(!r.ok||!d.ok){ setErr(d.error||"Could not open"); return;} window.open(d.url,"_blank"); }

  return <div className="space-y-4">
    {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
    {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
    <form id="doc-upload-form" action={upload} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div><label className="mb-1 block text-xs font-medium">Lead</label><select name="leadId" value={leadId} onChange={e=>setLeadId(e.target.value)} required className="w-full rounded-lg border px-3 py-2 text-sm">{leads.map(l=><option key={l.id} value={l.id}>{l.name} ({l.phone})</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">Application (optional)</label><select name="applicationId" className="w-full rounded-lg border px-3 py-2 text-sm"><option value="">No application</option>{filteredApps.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">Document type</label><select name="type" required className="w-full rounded-lg border px-3 py-2 text-sm">{DOC_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></div>
      <div><label className="mb-1 block text-xs font-medium">File (PDF/JPG/PNG, max 4MB)</label><input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required className="w-full rounded-lg border px-3 py-2 text-sm" /></div>
      <div className="sm:col-span-2 lg:col-span-4"><button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{pending?"Uploading...":"Upload Document"}</button></div>
    </form>

    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Lead</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">File</th><th className="px-3 py-3">Application</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Action</th></tr></thead>
      <tbody className="divide-y">{docs.map(d=><tr key={d.id}><td className="px-3 py-3 font-medium">{d.leadName}</td><td className="px-3 py-3">{d.type}</td><td className="px-3 py-3 text-xs text-slate-600">{d.fileName}</td><td className="px-3 py-3 text-xs">{d.applicationRef}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${d.status==="VERIFIED"?"bg-emerald-100 text-emerald-700":d.status==="REJECTED"?"bg-rose-100 text-rose-700":"bg-amber-100 text-amber-700"}`}>{d.status}</span>{d.rejectionReason && <div className="mt-1 text-xs text-rose-600">Reason: {d.rejectionReason}</div>}</td><td className="px-3 py-3"><button onClick={()=>openDoc(d.id)} className="rounded-lg border px-2.5 py-1.5 text-xs hover:bg-slate-50">View</button></td></tr>)}
      {docs.length===0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500">No documents uploaded.</td></tr>}</tbody></table>
    </div>
  </div>;
}
