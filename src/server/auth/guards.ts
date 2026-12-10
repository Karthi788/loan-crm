import { redirect } from "next/navigation";
import type { Role, User } from "@prisma/client";
import { db } from "@/server/db";
import { clearSessionCookie, getSession } from "./session";

export type AuthedUser = Pick<User, "id" | "name" | "email" | "role" | "isActive" | "sessionVersion">;

export async function getCurrentUser(): Promise<AuthedUser | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true, sessionVersion: true },
  });
  if (!user) return null;
  if (!user.isActive || user.sessionVersion !== session.sv) return null;
  return user;
}

export async function requireAuth(): Promise<AuthedUser> {
  const user = await getCurrentUser();
  if (!user) {
    await clearSessionCookie().catch(() => {});
    redirect("/login");
  }
  return user;
}

export async function requireRole(role: Role): Promise<AuthedUser> {
  const user = await requireAuth();
  if (user.role !== role) {
    redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/staff/dashboard");
  }
  return user;
}

export async function requireAnyRole(roles: Role[]): Promise<AuthedUser> {
  const user = await requireAuth();
  if (!roles.includes(user.role)) redirect("/login");
  return user;
}

export async function assertRole(user: AuthedUser | null, role: Role) {
  if (!user || user.role !== role || !user.isActive) throw new Error("Unauthorized");
}

export async function assertOwnerOrAdmin(user: AuthedUser, ownerId: string) {
  if (user.role === "ADMIN") return;
  if (user.id !== ownerId) throw new Error("Forbidden");
}
