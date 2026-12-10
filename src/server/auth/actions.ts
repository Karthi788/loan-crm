"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { verifyPassword } from "./password";
import { signSession, setSessionCookie, clearSessionCookie } from "./session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") || "").trim().toLowerCase(),
    password: String(formData.get("password") || ""),
  });
  if (!parsed.success) return { ok: false, error: "Invalid email or password." };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !user.isActive) return { ok: false, error: "Invalid credentials or account disabled." };
  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) return { ok: false, error: "Invalid credentials or account disabled." };

  const token = await signSession({ sub: user.id, role: user.role, sv: user.sessionVersion, email: user.email, name: user.name });
  await setSessionCookie(token);

  redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/staff/dashboard");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
