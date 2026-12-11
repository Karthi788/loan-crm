 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBankAction, toggleBankAction, createSchemeAction, toggleSchemeAction } from "@/server/services/banks.service";
import { formatINR } from "@/lib/utils";

type Bank = { id:string; name:string; code:string|null; isActive:boolean };
type Scheme = { id:string; bankId:string; bankName:string; name:string; interestRate:number; minAmount:number; maxAmount:number; tenureMinMonths:number; tenureMaxMonths:number; processingFeePct:number|null; requiredDocuments:string[]; isActive:boolean };
const DOC_TYPES=["PAN","AADHAAR","SALARY_SLIP","BANK_STATEMENT","PHOTO","ADDRESS_PROOF","ITR","OTHER"];

export function BanksClient({ banks, schemes }: { banks: Bank[]; schemes: Scheme[] }) {
  const router = useRouter();
  const [pending,start]=useTransition();
  const [msg,setMsg]=useState<string|null>(null); const [err,setErr]=useState<string|null>(null);

  function act(fn:()=>Promise<{ok:boolean; error?:string}>) { setErr(null); setMsg(null); start(async()=>{ const r=await fn(); if(!r.ok) setErr(r.error || "Error"); else { setMsg("Saved."); router.refresh(); }}); }

  return <div className="space-y-4">
    {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
    {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

    <div className="grid gap-4 xl:grid-cols-2">
      <div className="rounded-xl border bg-white p-4 space-y-4">
        <h2 className="font-semibold text-slate-900">Add Bank</h2>
        <form action={(fd)=>act(()=>createBankAction(fd))} className="grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="Bank name" className="rounded-lg border px-3 py-2 text-sm" />
          <input name="code" placeholder="Code (optional)" className="rounded-lg border px-3 py-2 text-sm" />
          <button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white sm:col-span-2 disabled:opacity-60">Add Bank</button>
        </form>
        <div className="divide-y border rounded-lg">
          {banks.map(b => <div key={b.id} className="flex items-center justify-between px-3 py-2 text-sm">
            <div><div className="font-medium">{b.name}</div><div className="text-xs text-slate-500">{b.code || "-"}</div></div>
            <button disabled={pending} onClick={()=>act(()=>toggleBankAction(b.id,!b.isActive))} className={`rounded-full px-2.5 py-1 text-xs font-medium ${b.isActive?"bg-emerald-100 text-emerald-700":"bg-slate-200 text-slate-600"}`}>{b.isActive?"Active":"Inactive"}</button>
          </div>)}
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-4">
        <h2 className="font-semibold text-slate-900">Add Loan Scheme</h2>
        <form action={(fd)=>act(()=>createSchemeAction(fd))} className="grid gap-3 sm:grid-cols-2">
          <select name="bankId" required className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"><option value="">Select bank</option>{banks.filter(b=>b.isActive).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <input name="name" required placeholder="Scheme name" className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
          <input name="interestRate" required type="number" step="0.01" placeholder="Interest % " className="rounded-lg border px-3 py-2 text-sm" />
          <input name="processingFeePct" type="number" step="0.01" placeholder="Processing fee %" className="rounded-lg border px-3 py-2 text-sm" />
          <input name="minAmount" required type="number" placeholder="Min amount" className="rounded-lg border px-3 py-2 text-sm" />
          <input name="maxAmount" required type="number" placeholder="Max amount" className="rounded-lg border px-3 py-2 text-sm" />
          <input name="tenureMinMonths" required type="number" placeholder="Min tenure (months)" className="rounded-lg border px-3 py-2 text-sm" />
          <input name="tenureMaxMonths" required type="number" placeholder="Max tenure (months)" className="rounded-lg border px-3 py-2 text-sm" />
          <div className="sm:col-span-2">
            <div className="mb-2 text-xs font-medium text-slate-600">Required documents</div>
            <div className="grid grid-cols-2 gap-2">{DOC_TYPES.map(d=><label key={d} className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" name="requiredDocuments" value={d} />{d}</label>)}</div>
          </div>
          <button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white sm:col-span-2 disabled:opacity-60">Add Scheme</button>
        </form>
      </div>
    </div>

    <div className="rounded-xl border bg-white overflow-x-auto">
      <div className="border-b px-4 py-3 font-semibold text-slate-900">Schemes</div>
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Bank</th><th className="px-3 py-3">Scheme</th><th className="px-3 py-3">Rate</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Tenure</th><th className="px-3 py-3">Required Docs</th><th className="px-3 py-3">Status</th></tr></thead>
        <tbody className="divide-y">
          {schemes.map(s => <tr key={s.id}>
            <td className="px-3 py-3">{s.bankName}</td>
            <td className="px-3 py-3 font-medium">{s.name}</td>
            <td className="px-3 py-3">{s.interestRate}%</td>
            <td className="px-3 py-3">{formatINR(s.minAmount)} - {formatINR(s.maxAmount)}</td>
            <td className="px-3 py-3">{s.tenureMinMonths}-{s.tenureMaxMonths}m</td>
            <td className="px-3 py-3 text-xs text-slate-600">{s.requiredDocuments.join(", ") || "-"}</td>
            <td className="px-3 py-3"><button disabled={pending} onClick={()=>act(()=>toggleSchemeAction(s.id,!s.isActive))} className={`rounded-full px-2.5 py-1 text-xs font-medium ${s.isActive?"bg-emerald-100 text-emerald-700":"bg-slate-200 text-slate-600"}`}>{s.isActive?"Active":"Inactive"}</button></td>
          </tr>)}
          {schemes.length===0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">No schemes yet.</td></tr>}
        </tbody>
      </table>
    </div>
  </div>;
}

