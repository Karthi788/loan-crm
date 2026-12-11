 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { verifyDocumentAction, rejectDocumentAction } from "@/server/services/documents.service";
import { formatIst } from "@/lib/time";

type Doc = { id:string; leadName:string; leadPhone:string; type:string; fileName:string; status:string; rejectionReason:string|null; uploadedBy:string; applicationRef:string; createdAt:string };

export function AdminDocumentsClient({ docs }: { docs: Doc[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg,setMsg]=useState<string|null>(null); const [err,setErr]=useState<string|null>(null);
  const [rejectId,setRejectId]=useState<string|null>(null); const [reason,setReason]=useState("");

  function verify(id:string){ setMsg(null); setErr(null); start(async()=>{ const r=await verifyDocumentAction(id); if(!r.ok) setErr(r.error); else {setMsg("Document verified."); router.refresh();} }); }
  function reject(){ if(!rejectId) return; setMsg(null); setErr(null); start(async()=>{ const r=await rejectDocumentAction(rejectId, reason); if(!r.ok) setErr(r.error); else {setMsg("Document rejected."); setRejectId(null); setReason(""); router.refresh();} }); }
  async function openDoc(id:string){ setErr(null); const r=await fetch(`/api/documents/${id}/signed-url`); const d=await r.json(); if(!r.ok||!d.ok) {setErr(d.error||"Could not open document"); return;} window.open(d.url, "_blank"); }

  const badge=(s:string)=>({UPLOADED:"bg-amber-100 text-amber-700",VERIFIED:"bg-emerald-100 text-emerald-700",REJECTED:"bg-rose-100 text-rose-700",PENDING:"bg-slate-100 text-slate-700"}[s]||"bg-slate-100 text-slate-700");

  return <div className="space-y-4">
    {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
    {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Lead</th><th className="px-3 py-3">Doc</th><th className="px-3 py-3">Application</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Uploaded by</th><th className="px-3 py-3">Actions</th></tr></thead>
        <tbody className="divide-y">
          {docs.map(d => <tr key={d.id}>
            <td className="px-3 py-3"><div className="font-medium text-slate-900">{d.leadName}</div><div className="text-xs text-slate-500">{d.leadPhone}</div></td>
            <td className="px-3 py-3"><div>{d.type}</div><div className="text-xs text-slate-500">{d.fileName}</div></td>
            <td className="px-3 py-3 text-xs text-slate-600">{d.applicationRef}</td>
            <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${badge(d.status)}`}>{d.status}</span>{d.rejectionReason && <div className="mt-1 text-xs text-rose-600">Reason: {d.rejectionReason}</div>}</td>
            <td className="px-3 py-3 text-slate-600">{d.uploadedBy}<div className="text-xs text-slate-400">{formatIst(d.createdAt)}</div></td>
            <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
              <button onClick={()=>openDoc(d.id)} className="rounded-lg border px-2.5 py-1.5 text-xs hover:bg-slate-50">View</button>
              {d.status==="UPLOADED" && <><button disabled={pending} onClick={()=>verify(d.id)} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50">Verify</button>
              <button disabled={pending} onClick={()=>setRejectId(d.id)} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50">Reject</button></>}
            </div></td>
          </tr>)}
          {docs.length===0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500">No documents found.</td></tr>}
        </tbody>
      </table>
    </div>
    {rejectId && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
      <h3 className="text-lg font-semibold">Reject Document</h3>
      <p className="mt-1 text-sm text-slate-500">Reason is required. Staff can re-upload after rejection.</p>
      <textarea value={reason} onChange={e=>setReason(e.target.value)} className="mt-3 w-full rounded-lg border px-3 py-2 text-sm" rows={3} placeholder="Reason for rejection" />
      <div className="mt-4 flex justify-end gap-2"><button onClick={()=>setRejectId(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button><button disabled={pending} onClick={reject} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">Reject</button></div>
    </div></div>}
  </div>;
}
