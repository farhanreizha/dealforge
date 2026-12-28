import { generateEntityId } from "@/modules/shared/ids";
import type { DealForgeDb } from "@/server/db";
import { activityLogs } from "@/server/db/schema";

export type DbTransaction = Parameters<Parameters<DealForgeDb["transaction"]>[0]>[0];

export const ACTIVITY_ACTIONS = [
  "PITCH_DRAFTED",
  "PITCH_SUBMITTED",
  "PITCH_UPDATED",
  "PITCH_RESUBMITTED",
  "PITCH_RETURNED",
  "PITCH_REJECTED",
  "DEAL_LOCKED_MOU_ISSUED",
  "DEAL_REJECTED",
  "DELIVERABLE_CREATED",
  "DELIVERABLE_UPDATED",
  "DELIVERABLE_DRAFT_SUBMITTED",
  "DELIVERABLE_RESUBMITTED",
  "DELIVERABLE_LIVE_SUBMITTED",
  "REVISION_REQUESTED",
  "DELIVERABLE_APPROVED",
  "DELIVERABLE_LIVE_VERIFIED",
  "DEAL_READY_FOR_FINANCE",
  "REVISION_NOTE_ADDED",
  "REVISION_NOTE_RESOLVED",
  "REVISION_NOTE_REOPENED",
  "INVOICE_ISSUED",
  "PAYOUT_CONFIRMED",
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export interface RecordActivityLogInput {
  dealId: string;
  actorId: string;
  action: ActivityAction;
  summary: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export async function recordActivityLog(
  tx: DbTransaction,
  input: RecordActivityLogInput
): Promise<void> {
  await tx.insert(activityLogs).values({
    id: generateEntityId("log"),
    dealId: input.dealId,
    actorId: input.actorId,
    action: input.action,
    summary: input.summary,
    payloadJson: JSON.stringify(input.payload ?? {}),
    createdAt: input.createdAt,
  });
}
