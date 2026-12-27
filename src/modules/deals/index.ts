import { createDealModule } from "@/modules/deals/deal-module";
import { db } from "@/server/db";

export { createDealModule } from "@/modules/deals/deal-module";
export type {
  CreatePitchResult,
  DealActor,
  DealError,
  DealErrorCode,
  DealModule,
  DealModuleDeps,
  DealOk,
  DealRecord,
  DealResult,
  DocumentRecord,
  ReviewDealResult,
  RevisePitchResult,
} from "@/modules/deals/deal-module";
export type {
  PitchSubmissionInput,
  ReviewDealInput,
  UpdatePitchInput,
} from "@/modules/deals/schemas";

/** Default production Deal module wired to the singleton SQLite database. */
export const dealModule = createDealModule({ db });
