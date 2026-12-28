import { createCampaignModule } from "@/modules/campaigns/campaign-module";
import { db } from "@/server/db";

export {
  canTransitionCampaign,
  createCampaignModule,
} from "@/modules/campaigns/campaign-module";
export type {
  CampaignActor,
  CampaignError,
  CampaignErrorCode,
  CampaignModule,
  CampaignModuleDeps,
  CampaignOk,
  CampaignRecord,
  CampaignResult,
  CreateCampaignResult,
  ListCampaignsResult,
  UpdateCampaignResult,
} from "@/modules/campaigns/campaign-module";
export type {
  CreateCampaignInput,
  UpdateCampaignInput,
} from "@/modules/campaigns/schemas";

/** Default production Campaign module wired to the singleton SQLite database. */
export const campaignModule = createCampaignModule({ db });
