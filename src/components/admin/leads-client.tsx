 "use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { createLeadAction, bulkCreateLeadsAction } from "@/server/services/leads.service";
import { formatIst } from "@/lib/time";
import { formatINR } from "@/lib/utils";
import { assignLeadsAction, autoDistributeAction } from "@/server/services/distribution.service";

type Lead = { id: string; name: string; phone: string; email: string | null; city: string | null; source: string | null; loanAmount: number | null; status: string; createdAt: string; currentAssignee: { id: string; name: string } | null };
type Staff = { id: string; name: string };
type ImportRow = { name: string; phone: string; email?: string; city?: string; source?: string; loanAmount?: string; notes?: string };

export function LeadsClient({ items, total, page, pageSize, q, status, staff, basePath = "/admin/leads" }: { items: Lead[]; total: number; page: number; pageSize: number; q: string; status: string; staff: Staff[]; basePath?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [assignTo, setAssignTo] = useState(staff[0]?.id || "");

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const allSelected = items.length > 0 && items.every(i => selected.includes(i.id));
  function toggleAll() { setSelected(allSelected ? [] : items.map(i => i.id)); }
  function toggle(id: string) { setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]); }
  function go(next: Partial<{q:string;status:string;page:number}>) {
    const sp = new URLSearchParams();
    const nq = next.q ?? q; const ns = next.status ?? status; const np = next.page ?? 1;
    if (nq) sp.set("q", nq); if (ns) sp.set("status", ns); sp.set("page", String(np));
    router.push(`${basePath}?${sp.toString()}`);
  }

  async function onCreate(formData: FormData) {
    setErr(null); setMsg(null);
    start(async () => {
      const res = await createLeadAction(formData);
      if (!res.ok) { setErr(res.error); return; }
      setMsg(res.warning || "Lead created.");
      setShowAdd(false);
      router.refresh();
    });
  }

  async function onAssign() {
    if (!selected.length) { setErr("Select leads first."); return; }
    setErr(null); setMsg(null);
    start(async () => {
      const res = await assignLeadsAction(selected, assignTo);
      if (!res.ok) { setErr(res.error); return; }
      setMsg(`Assigned ${res.count} lead(s).`);
      setSelected([]);
      router.refresh();
    });
  }

  async function onAutoDistribute() {
    if (!selected.length) { setErr("Select leads to auto-distribute (or use Distribution page for bulk)."); return; }
    setErr(null); setMsg(null);
    start(async () => {
      const res = await autoDistributeAction(selected);
      if (!res.ok) { setErr(res.error); return; }
      setMsg(`Auto-distributed ${res.count} lead(s) across ${res.staffCount} staff.`);
      setSelected([]);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-600">Search</label>
            <input defaultValue={q} onKeyDown={(e)=>{ if(e.key==='Enter') go({q:(e.target as HTMLInputElement).value,page:1}); }} placeholder="Name, phone, city..." className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <select defaultValue={status} onChange={(e)=>go({status:e.target.value,page:1})} className="w-full rounded-lg border px-3 py-2 text-sm">
              <option value="">All statuses</option>
              {["NEW","ASSIGNED","CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"].map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>setShowImport(v=>!v)} className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50">Import CSV/XLSX</button>
          <button onClick={()=>setShowAdd(v=>!v)} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">Add Lead</button>
        </div>
      </div>

      {msg && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showAdd && (
        <form action={onCreate} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div><label className="mb-1 block text-xs font-medium">Name *</label><input name="name" required className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div><label className="mb-1 block text-xs font-medium">Phone *</label><input name="phone" required className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div><label className="mb-1 block text-xs font-medium">Email</label><input name="email" type="email" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div><label className="mb-1 block text-xs font-medium">City</label><input name="city" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div><label className="mb-1 block text-xs font-medium">Source</label><input name="source" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div><label className="mb-1 block text-xs font-medium">Loan Amount</label><input name="loanAmount" type="number" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div className="sm:col-span-2 lg:col-span-3"><label className="mb-1 block text-xs font-medium">Notes</label><input name="notes" className="w-full rounded-lg border px-3 py-2 text-sm"/></div>
          <div className="sm:col-span-2 lg:col-span-3 flex gap-2"><button disabled={pending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{pending?"Saving...":"Save Lead"}</button><button type="button" onClick={()=>setShowAdd(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button></div>
        </form>
      )}

      {showImport && <ImportPanel onDone={(m)=>{setMsg(m); setShowImport(false); router.refresh();}} onError={setErr} />}

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-slate-600">{selected.length} selected / {total} total</div>
        <div className="flex flex-wrap gap-2">
          <select value={assignTo} onChange={e=>setAssignTo(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">
            {staff.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button disabled={pending} onClick={onAssign} className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60">Assign Selected</button>
          <button disabled={pending} onClick={onAutoDistribute} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">Auto-distribute Selected</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>
              <th className="px-3 py-3">Name</th>
              <th className="px-3 py-3">Phone</th>
              <th className="px-3 py-3">City</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Assignee</th>
              <th className="px-3 py-3">Amount</th>
              <th className="px-3 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map(l => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-3 py-3"><input type="checkbox" checked={selected.includes(l.id)} onChange={()=>toggle(l.id)} /></td>
                <td className="px-3 py-3 font-medium text-slate-900">{l.name}<div className="text-xs text-slate-500">{l.source || "-"}</div></td>
                <td className="px-3 py-3">{l.phone}</td>
                <td className="px-3 py-3">{l.city || "-"}</td>
                <td className="px-3 py-3"><StatusBadge status={l.status} /></td>
                <td className="px-3 py-3">{l.currentAssignee?.name || <span className="text-slate-400">Unassigned</span>}</td>
                <td className="px-3 py-3">{l.loanAmount ? formatINR(l.loanAmount) : "-"}</td>
                <td className="px-3 py-3 text-slate-500">{formatIst(l.createdAt, "dd MMM yyyy")}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={8} className="px-3 py-10 text-center text-slate-500">No leads found.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <div className="text-slate-500">Page {page} of {totalPages}</div>
        <div className="flex gap-2">
          <button disabled={page<=1} onClick={()=>go({page: page-1})} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Prev</button>
          <button disabled={page>=totalPages} onClick={()=>go({page: page+1})} className="rounded-lg border px-3 py-1.5 disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string,string> = { NEW:"bg-slate-100 text-slate-700", ASSIGNED:"bg-blue-100 text-blue-700", CONTACTED:"bg-amber-100 text-amber-700", INTERESTED:"bg-emerald-100 text-emerald-700", NOT_INTERESTED:"bg-rose-100 text-rose-700", FOLLOW_UP:"bg-violet-100 text-violet-700", CONVERTED:"bg-green-100 text-green-700", CLOSED:"bg-gray-200 text-gray-700" };
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${map[status] || "bg-slate-100 text-slate-700"}`}>{status}</span>;
}

function ImportPanel({ onDone, onError }: { onDone: (msg: string) => void; onError: (e: string) => void }) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();

  function downloadSample() {
    const sample = "name,phone,email,city,source,loanAmount,notes\nRahul Sharma,9876543210,rahul@example.com,Mumbai,Website,500000,Interested in personal loan\nPriya Patel,9123456780,priya@example.com,Delhi,Referral,300000,Call after 6pm\n";
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "lead_import_sample.csv"; a.click(); URL.revokeObjectURL(url);
  }

  function parseFile(file: File) {
    setErrors([]); setRows([]);
    const ext = file.name.toLowerCase().split(".").pop();
    const handle = (data: Record<string, unknown>[]) => {
      const toStr = (v: unknown) => String(v ?? "").trim();
      const mapped: ImportRow[] = data.map((r) => ({
        name: toStr(r.name || r.Name),
        phone: toStr(r.phone || r.Phone || r.mobile || r.Mobile),
        email: toStr(r.email || r.Email),
        city: toStr(r.city || r.City),
        source: toStr(r.source || r.Source),
        loanAmount: toStr(r.loanAmount || r.loan_amount || r.Amount),
        notes: toStr(r.notes || r.Notes),
      })).filter(r => r.name || r.phone);
      const errs: string[] = [];
      const seen = new Set<string>();
      mapped.forEach((r, idx) => {
        const rowNum = idx + 2;
        if (!r.name) errs.push(`Row ${rowNum}: name is required`);
        const digits = r.phone.replace(/\D/g, "");
        if (digits.length < 10) errs.push(`Row ${rowNum}: invalid phone (${r.phone})`);
        const norm = digits.length > 10 ? digits.slice(-10) : digits;
        if (seen.has(norm)) errs.push(`Row ${rowNum}: duplicate phone in file (${r.phone})`);
        seen.add(norm);
        if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) errs.push(`Row ${rowNum}: invalid email`);
      });
      setRows(mapped);
      setErrors(errs);
    };

    if (ext === "csv") {
      Papa.parse(file, { header: true, skipEmptyLines: true, complete: (res) => handle(res.data as Record<string, unknown>[]) });
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const wb = XLSX.read(e.target?.result, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });
        handle(json);
      };
      reader.readAsArrayBuffer(file);
    }
  }

  function importNow() {
    if (!rows.length) { onError("No rows to import."); return; }
    const hardErrors = errors.filter(e => e.includes("required") || e.includes("invalid phone"));
    if (hardErrors.length) { onError("Fix validation errors before import."); return; }
    start(async () => {
      const res = await bulkCreateLeadsAction(rows);
      if (!res.ok) { onError("Import failed."); return; }
      onDone(`Imported ${res.created} leads. DB duplicates skipped: ${res.dbDuplicates}. In-file duplicates skipped: ${res.inFileDuplicates}.`);
    });
  }

  return (
    <div className="rounded-xl border bg-white p-4 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-slate-900">Bulk Import Leads</h3>
          <p className="text-sm text-slate-500">Upload CSV/XLSX. Required columns: name, phone. Optional: email, city, source, loanAmount, notes.</p>
        </div>
        <button onClick={downloadSample} className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50">Download Sample CSV</button>
      </div>
      <input type="file" accept=".csv,.xlsx,.xls" onChange={(e)=>{ const f=e.target.files?.[0]; if(f) parseFile(f); }} className="block w-full text-sm" />
      {errors.length > 0 && (
        <div className="rounded-lg bg-amber-50 p-3">
          <div className="mb-1 text-sm font-medium text-amber-800">Validation issues ({errors.length})</div>
          <ul className="max-h-40 overflow-auto text-xs text-amber-800 list-disc pl-5">{errors.slice(0,50).map((e,i)=><li key={i}>{e}</li>)}</ul>
        </div>
      )}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="text-sm text-slate-600">Preview ({Math.min(rows.length, 10)} of {rows.length} rows)</div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="min-w-full text-xs"><thead className="bg-slate-50"><tr>{["name","phone","email","city","source","loanAmount"].map(h=><th key={h} className="px-2 py-2 text-left">{h}</th>)}</tr></thead>
              <tbody className="divide-y">{rows.slice(0,10).map((r,i)=><tr key={i}>{["name","phone","email","city","source","loanAmount"].map(h=><td key={h} className="px-2 py-2">{String((r as Record<string,string>)[h]||"")}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <button disabled={pending} onClick={importNow} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{pending?"Importing...":"Confirm Import"}</button>
        </div>
      )}
    </div>
  );
}
