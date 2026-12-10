"use client";
import { useMemo, useState } from "react";
import { formatINR } from "@/lib/utils";

type Call = { id: string; outcome: string; remarks: string | null; calledAt: string; by: string };
type Follow = { id: string; dueAt: string; note: string | null; status: string };
type App = { id: string; referenceNumber: string | null; status: string; requestedAmount: number; approvedAmount: number | null; disbursedAmount: number | null; bankName: string; schemeName: string };
type Doc = { id: string; type: string; status: string; fileName: string; createdAt: string };
type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  source: string | null;
  status: string;
  loanAmount: number | null;
  createdAt: string;
  assignee: string | null;
  calls: Call[];
  followUps: Follow[];
  applications: App[];
  documents: Doc[];
};

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-slate-100 text-slate-700",
  ASSIGNED: "bg-blue-100 text-blue-700",
  CONTACTED: "bg-amber-100 text-amber-700",
  INTERESTED: "bg-emerald-100 text-emerald-700",
  NOT_INTERESTED: "bg-rose-100 text-rose-700",
  FOLLOW_UP: "bg-violet-100 text-violet-700",
  CONVERTED: "bg-green-100 text-green-700",
  CLOSED: "bg-gray-200 text-gray-700",
};

export function CustomersClient({ customers, leadsPath = "/admin/leads" }: { customers: Customer[]; leadsPath?: string }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return customers.filter((c) => {
      if (status && c.status !== status) return false;
      if (!needle) return true;
      return [c.name, c.phone, c.email, c.city, c.assignee].some((v) => (v || "").toLowerCase().includes(needle));
    });
  }, [customers, q, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">Search customers</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, email, city, assignee" className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
            <option value="">All statuses</option>
            {Object.keys(STATUS_COLORS).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="text-sm text-slate-500">{filtered.length} of {customers.length} shown</div>
      </div>

      <div className="space-y-3">
        {filtered.map((c) => {
          const open = openId === c.id;
          return (
            <div key={c.id} className="rounded-xl border bg-white">
              <button onClick={() => setOpenId(open ? null : c.id)} className="flex w-full flex-col gap-2 px-4 py-3 text-left sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{c.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[c.status] || "bg-slate-100 text-slate-700"}`}>{c.status}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {c.phone}{c.city ? ` • ${c.city}` : ""}{c.email ? ` • ${c.email}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>Owner: <span className="font-medium text-slate-700">{c.assignee || "Unassigned"}</span></span>
                  <span className="font-medium text-slate-700">{c.loanAmount ? formatINR(c.loanAmount) : "-"}</span>
                  <span>{open ? "Hide" : "Details"}</span>
                </div>
              </button>

              {open && (
                <div className="border-t px-4 py-4">
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-3">
                      <Info title="Overview">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <Field label="Phone" value={c.phone} />
                          <Field label="Email" value={c.email || "-"} />
                          <Field label="City" value={c.city || "-"} />
                          <Field label="Source" value={c.source || "-"} />
                          <Field label="Created" value={new Date(c.createdAt).toLocaleDateString("en-IN")} />
                          <Field label="Loan amount" value={c.loanAmount ? formatINR(c.loanAmount) : "-"} />
                        </div>
                      </Info>

                      <Info title={`Call history (${c.calls.length})`}>
                        {c.calls.length === 0 && <div className="text-xs text-slate-500">No calls logged.</div>}
                        <div className="space-y-2">
                          {c.calls.map((call) => (
                            <div key={call.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-slate-800">{call.outcome}</span>
                                <span className="text-slate-500">{new Date(call.calledAt).toLocaleString("en-IN")}</span>
                              </div>
                              {call.remarks && <div className="mt-1 text-slate-600">{call.remarks}</div>}
                              <div className="mt-1 text-slate-400">by {call.by}</div>
                            </div>
                          ))}
                        </div>
                      </Info>
                    </div>

                    <div className="space-y-3">
                      <Info title={`Follow-ups (${c.followUps.length})`}>
                        {c.followUps.length === 0 && <div className="text-xs text-slate-500">No pending follow-ups.</div>}
                        <div className="space-y-2">
                          {c.followUps.map((f) => (
                            <div key={f.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-slate-800">{new Date(f.dueAt).toLocaleString("en-IN")}</span>
                                <span className="text-slate-500">{f.status}</span>
                              </div>
                              {f.note && <div className="mt-1 text-slate-600">{f.note}</div>}
                            </div>
                          ))}
                        </div>
                      </Info>

                      <Info title={`Applications (${c.applications.length})`}>
                        {c.applications.length === 0 && <div className="text-xs text-slate-500">No applications.</div>}
                        <div className="space-y-2">
                          {c.applications.map((a) => (
                            <div key={a.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-slate-800">{a.bankName} • {a.schemeName}</span>
                                <span className="text-slate-500">{a.status}</span>
                              </div>
                              <div className="mt-1 text-slate-500">
                                {a.referenceNumber || a.id.slice(-8)} • Requested {formatINR(a.requestedAmount)}
                                {a.approvedAmount != null ? ` • Approved ${formatINR(a.approvedAmount)}` : ""}
                              </div>
                            </div>
                          ))}
                        </div>
                      </Info>

                      <Info title={`Documents (${c.documents.length})`}>
                        {c.documents.length === 0 && <div className="text-xs text-slate-500">No documents.</div>}
                        <div className="flex flex-wrap gap-2">
                          {c.documents.map((d) => (
                            <span key={d.id} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{d.type}: {d.status}</span>
                          ))}
                        </div>
                      </Info>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <a href={`tel:${c.phone}`} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Call</a>
                    <a href={`${leadsPath}?q=${encodeURIComponent(c.phone)}`} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-slate-50">Open lead</a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <div className="rounded-xl border bg-white px-4 py-10 text-center text-sm text-slate-500">No customers found.</div>}
      </div>
    </div>
  );
}

function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-slate-900">{title}</h4>
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-slate-400">{label}</div>
      <div className="font-medium text-slate-700">{value}</div>
    </div>
  );
}
