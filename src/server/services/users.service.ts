"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/guards";
import { hashPassword } from "@/server/auth/password";
import { audit } from "./audit.service";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional().default(""),
  password: z.string().min(6).optional().default(""),
  role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
});

export async function createEmployeeAction(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false as const, error: "Invalid input." };
  if (!parsed.data.password || parsed.data.password.length < 6) return { ok: false as const, error: "Password (min 6 chars) is required." };
  const exists = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (exists) return { ok: false as const, error: "Email already exists." };
  const user = await db.user.create({
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      phone: parsed.data.phone?.trim() || null,
      passwordHash: await hashPassword(parsed.data.password),
      role: parsed.data.role,
      isActive: true,
    },
  });
  await audit(db, { actorId: admin.id, action: "USER_CREATED", entityType: "User", entityId: user.id, after: { email: user.email, role: user.role } });
  revalidatePath("/admin/employees");
  return { ok: true as const };
}

export async function toggleUserActiveAction(userId: string, isActive: boolean) {
  const admin = await requireRole("ADMIN");
  if (admin.id === userId) return { ok: false as const, error: "You cannot deactivate yourself." };
  const before = await db.user.findUnique({ where: { id: userId }, select: { isActive: true } });
  await db.user.update({ where: { id: userId }, data: { isActive, sessionVersion: { increment: 1 } } });
  await audit(db, { actorId: admin.id, action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED", entityType: "User", entityId: userId, before, after: { isActive } });
  revalidatePath("/admin/employees");
  return { ok: true as const };
}

export async function resetPasswordAction(userId: string, password: string) {
  const admin = await requireRole("ADMIN");
  if (!password || password.length < 6) return { ok: false as const, error: "Password must be at least 6 characters." };
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } } });
  await audit(db, { actorId: admin.id, action: "USER_PASSWORD_RESET", entityType: "User", entityId: userId });
  revalidatePath("/admin/employees");
  return { ok: true as const };
}
