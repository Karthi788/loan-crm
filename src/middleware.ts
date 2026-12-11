import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "lf_session";

async function readSession(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload as { sub?: string; role?: "ADMIN" | "STAFF"; sv?: number };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = pathname === "/login" || pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.startsWith("/api/auth");
  const session = await readSession(req);

  if (pathname === "/") {
    const url = req.nextUrl.clone();
    if (!session?.role) { url.pathname = "/login"; return NextResponse.redirect(url); }
    url.pathname = session.role === "ADMIN" ? "/admin/dashboard" : "/staff/dashboard";
    return NextResponse.redirect(url);
  }

  // Retire the old separate mobile UI: send every legacy link to the responsive admin UI.
  if (pathname === "/mobile/admin" || pathname.startsWith("/mobile/admin/")) {
    const url = req.nextUrl.clone();
    const rest = pathname.slice("/mobile/admin".length);
    url.pathname = rest && rest !== "/more" ? `/admin${rest}` : "/admin/dashboard";
    return NextResponse.redirect(url);
  }

  if (isPublic) {
    if (pathname === "/login" && session?.role) {
      const url = req.nextUrl.clone();
      url.pathname = session.role === "ADMIN" ? "/admin/dashboard" : "/staff/dashboard";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (!session?.role) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const isAdminArea = pathname.startsWith("/admin");
  const isStaffArea = pathname.startsWith("/staff");

  if (isAdminArea && session.role !== "ADMIN") {
    const url = req.nextUrl.clone(); url.pathname = "/staff/dashboard"; return NextResponse.redirect(url);
  }
  if (isStaffArea && session.role !== "STAFF") {
    const url = req.nextUrl.clone(); url.pathname = "/admin/dashboard"; return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
