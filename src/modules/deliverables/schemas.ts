import { z } from "zod";
import { httpUrlSchema, isoDateSchema } from "@/modules/shared/schemas";
import {
  DELIVERABLE_TYPES,
  type DeliverableStatus,
} from "@/server/db/schema";

export { httpUrlSchema };

const timestampRegex = /^(\d{1,2}:)?\d{2}:\d{2}$/;

export const timestampRefSchema = z
  .string()
  .trim()
  .regex(timestampRegex, "Timestamp must use MM:SS or HH:MM:SS format (e.g., 01:15)");

export const createDeliverableSchema = z.object({
  type: z.enum(DELIVERABLE_TYPES),
  title: z
    .string()
    .trim()
    .min(3, "Deliverable title must be at least 3 characters")
    .max(160),
  description: z.string().trim().max(1000).default(""),
  dueDate: isoDateSchema("Due date must use YYYY-MM-DD format"),
});

export const updateDeliverableSchema = z
  .object({
    type: z.enum(DELIVERABLE_TYPES).optional(),
    title: z
      .string()
      .trim()
      .min(3, "Deliverable title must be at least 3 characters")
      .max(160)
      .optional(),
    description: z.string().trim().max(1000).optional(),
    dueDate: isoDateSchema("Due date must use YYYY-MM-DD format").optional(),
  })
  .refine(
    (data) =>
      data.type !== undefined ||
      data.title !== undefined ||
      data.description !== undefined ||
      data.dueDate !== undefined,
    { message: "At least one field must be provided to update a deliverable" }
  );

export const submitDeliverableUrlSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("draft"),
    draftUrl: httpUrlSchema,
  }),
  z.object({
    kind: z.literal("live"),
    liveUrl: httpUrlSchema,
  }),
]);

export const reviewDeliverableSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request_revision"),
    timestampRef: timestampRefSchema.default("00:00"),
    comment: z
      .string()
      .trim()
      .min(5, "Revision note must be at least 5 characters")
      .max(1000),
  }),
  z.object({
    action: z.literal("approve"),
  }),
  z.object({
    action: z.literal("verify_live"),
  }),
]);

export const createRevisionNoteSchema = z.object({
  timestampRef: timestampRefSchema.default("00:00"),
  comment: z
    .string()
    .trim()
    .min(5, "Revision note must be at least 5 characters")
    .max(1000),
});

export const toggleRevisionNoteSchema = z.object({
  isResolved: z.boolean(),
});

export function shouldAdvanceDealToFinance(
  deliverableStatuses: DeliverableStatus[]
): boolean {
  if (deliverableStatuses.length === 0) return false;
  return deliverableStatuses.every((status) => status === "live_verified");
}

export type CreateDeliverableInput = z.infer<typeof createDeliverableSchema>;
export type UpdateDeliverableInput = z.infer<typeof updateDeliverableSchema>;
export type SubmitDeliverableUrlInput = z.infer<typeof submitDeliverableUrlSchema>;
export type ReviewDeliverableInput = z.infer<typeof reviewDeliverableSchema>;
