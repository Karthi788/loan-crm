 "use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";
const COLORS = ["#0f172a","#059669","#f59e0b","#ef4444","#6366f1","#64748b"];
export function StaffPerformanceCharts({ days, outcomes }: { days: { day: string; calls: number }[]; outcomes: { name: string; value: number }[] }) {
  return <div className="grid gap-4 xl:grid-cols-2">
    <div className="rounded-xl border bg-white p-4"><h2 className="font-semibold text-slate-900">Daily calls (30 days)</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={days}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" tick={{fontSize:10}} interval={2} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="calls" fill="#0f172a" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></div></div>
    <div className="rounded-xl border bg-white p-4"><h2 className="font-semibold text-slate-900">Call outcomes (30 days)</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={outcomes} dataKey="value" nameKey="name" outerRadius={100} label>{outcomes.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></div>
  </div>;
}
