import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/guards";
import { getExportTable, toCsv, type ExportType } from "@/server/services/reports.service";

const TYPES: ExportType[] = ["leads", "calls", "applications", "followups", "staff"];

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = (searchParams.get("type") || "leads") as ExportType;
  if (!TYPES.includes(type)) {
    return NextResponse.json({ ok: false, error: "Unknown export type." }, { status: 400 });
  }

  try {
    const table = await getExportTable(type, searchParams.get("from") || undefined, searchParams.get("to") || undefined);
    const csv = toCsv(table.headers, table.rows);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${table.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: (err as Error).message || "Export failed." }, { status: 500 });
  }
}
