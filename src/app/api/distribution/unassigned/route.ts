import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/guards";
import { autoDistributeAction } from "@/server/services/distribution.service";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const count = Math.max(1, Math.min(2000, Number(searchParams.get("count") || "100")));
  const leads = await db.lead.findMany({ where: { status: "NEW", currentAssigneeId: null }, select: { id: true }, take: count, orderBy: { createdAt: "asc" } });
  if (!leads.length) return NextResponse.json({ ok: false, error: "No unassigned NEW leads found." }, { status: 400 });
  const res = await autoDistributeAction(leads.map(l => l.id));
  return NextResponse.json(res, { status: res.ok ? 200 : 400 });
}
