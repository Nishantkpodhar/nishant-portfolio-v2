import { z } from "zod";

const password = z
  .string()
  .min(1)
  .max(128)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must not exceed 72 bytes");

export const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password,
}).strict();

export const bootstrapAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  displayName: z.string().trim().min(1).max(100),
  password: password.min(12, "Password must be at least 12 characters"),
});
