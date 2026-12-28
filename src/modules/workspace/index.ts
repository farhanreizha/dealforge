import { createWorkspaceQueries } from "@/modules/workspace/workspace-queries";
import { db } from "@/server/db";

export { createWorkspaceQueries } from "@/modules/workspace/workspace-queries";
export type {
  ActivityLogRecord,
  CampaignRecord,
  CreatorProfileRecord,
  DealRecord,
  DealRoom,
  DealRoomActivityLog,
  DealRoomDeliverable,
  DeliverableRecord,
  DocumentRecord,
  MediaKitSnapshot,
  PayoutRecord,
  RevisionNoteRecord,
  WorkspaceCreator,
  WorkspaceDeal,
  WorkspaceQueries,
  WorkspaceQueriesDeps,
  WorkspaceViewer,
} from "@/modules/workspace/workspace-queries";

/** Default production Workspace read module wired to the singleton SQLite database. */
export const workspaceQueries = createWorkspaceQueries({ db });
