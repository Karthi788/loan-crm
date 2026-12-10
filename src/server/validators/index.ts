import { z } from "zod";
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const leadSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().optional(),
  source: z.string().optional(),
  loanAmount: z.coerce.number().positive().optional().or(z.literal("")),
  notes: z.string().optional(),
});
export const callLogSchema = z.object({
  leadId: z.string().min(1),
  outcome: z.enum(["CONNECTED","NO_ANSWER","BUSY","SWITCHED_OFF","WRONG_NUMBER","CALLBACK"]),
  remarks: z.string().optional(),
  durationSec: z.coerce.number().int().min(0).optional(),
  followUpDate: z.string().optional().or(z.literal("")),
  nextStatus: z.enum(["CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"]).optional().or(z.literal("")),
});
export const employeeSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(["ADMIN","STAFF"]).default("STAFF"),
});
