import { z } from "zod";
import { USER_ROLES } from "@/server/db/schema";

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  next: z.string().optional(),
});

export const demoSwitchSchema = z.object({
  role: z.enum(USER_ROLES),
  next: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type DemoSwitchInput = z.infer<typeof demoSwitchSchema>;
