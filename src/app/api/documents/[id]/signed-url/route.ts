import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/guards";
import { getSupabaseAdmin, getBucket } from "@/server/storage/supabase";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const doc = await db.document.findUnique({ where: { id: params.id }, include: { lead: { select: { currentAssigneeId: true } } } });
  if (!doc) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && doc.lead.currentAssigneeId !== user.id && doc.uploadedById !== user.id) {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage.from(getBucket()).createSignedUrl(doc.storageKey, 120);
    if (error || !data?.signedUrl) return NextResponse.json({ ok: false, error: error?.message || "Could not sign URL" }, { status: 500 });
    return NextResponse.json({ ok: true, url: data.signedUrl });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Storage not configured";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
