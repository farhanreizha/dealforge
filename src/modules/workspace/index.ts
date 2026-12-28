import { createWorkspaceQueries } from "@/modules/workspace/workspace-queries";
import { db } from "@/server/db";

export { createWorkspaceQueries } from "@/modules/workspace/workspace-queries";
export {
  buildBrandWorkspace,
  buildCreatorWorkspace,
  buildFinanceWorkspace,
  buildManagerWorkspace,
  resolveDealPayoutSummary,
  type BrandDealSummaryItem,
  type BrandWorkspaceViewModel,
  type CreatorDealCardItem,
  type CreatorWorkspaceViewModel,
  type DealPayoutSummary,
  type FinanceDealItem,
  type FinanceWorkspaceViewModel,
  type ManagerRevisionDeliverable,
  type ManagerWorkspaceViewModel,
} from "@/modules/workspace/view-models";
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
