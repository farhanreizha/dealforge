import { z } from "zod";

export const pitchDraftSchema = z.object({
  mode: z.literal("draft"),
  campaignId: z.string().trim().min(1, "Campaign is required"),
  title: z.string().trim().min(3, "Draft title must be at least 3 characters").max(160),
  pitchSummary: z.string().trim().max(3000).default(""),
  agreedAmount: z.coerce
    .number()
    .int("Proposed amount must be a whole number")
    .min(0, "Amount cannot be negative")
    .default(0),
});

export const pitchFinalSchema = z.object({
  mode: z.literal("submitted"),
  campaignId: z.string().trim().min(1, "Campaign is required"),
  title: z.string().trim().min(5, "Pitch title must be at least 5 characters").max(160),
  pitchSummary: z
    .string()
    .trim()
    .min(20, "Pitch summary must be at least 20 characters before submitting")
    .max(3000),
  agreedAmount: z.coerce
    .number()
    .int("Proposed amount must be a whole number")
    .min(100_000, "Proposed amount must be at least Rp100,000"),
});

export const pitchSubmissionSchema = z.discriminatedUnion("mode", [
  pitchDraftSchema,
  pitchFinalSchema,
]);

export const updatePitchSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("draft"),
    title: z.string().trim().min(3, "Draft title must be at least 3 characters").max(160),
    pitchSummary: z.string().trim().max(3000).default(""),
    agreedAmount: z.coerce.number().int().min(0).default(0),
  }),
  z.object({
    mode: z.literal("submitted"),
    title: z.string().trim().min(5, "Pitch title must be at least 5 characters").max(160),
    pitchSummary: z
      .string()
      .trim()
      .min(20, "Pitch summary must be at least 20 characters before submitting")
      .max(3000),
    agreedAmount: z.coerce
      .number()
      .int("Proposed amount must be a whole number")
      .min(100_000, "Proposed amount must be at least Rp100,000"),
  }),
]);

export const reviewDealSchema = z.discriminatedUnion("decision", [
  z.object({
    decision: z.literal("returned"),
    returnReason: z
      .string()
      .trim()
      .min(10, "Please provide a clear revision reason (at least 10 characters)")
      .max(1000),
  }),
  z.object({
    decision: z.literal("rejected"),
    returnReason: z.string().trim().max(1000).optional(),
  }),
  z.object({
    decision: z.literal("active"),
    agreedAmount: z.coerce.number().int().min(100_000).optional(),
  }),
]);

export type PitchSubmissionInput = z.infer<typeof pitchSubmissionSchema>;
export type UpdatePitchInput = z.infer<typeof updatePitchSchema>;
export type ReviewDealInput = z.infer<typeof reviewDealSchema>;
