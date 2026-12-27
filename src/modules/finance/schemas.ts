import { z } from "zod";
import { httpUrlSchema } from "@/modules/deliverables/schemas";

export const confirmPayoutSchema = z.object({
  proofUrl: httpUrlSchema,
  notes: z.string().trim().max(500).optional(),
});

export type ConfirmPayoutInput = z.infer<typeof confirmPayoutSchema>;
