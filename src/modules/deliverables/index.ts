import { createDeliverableModule } from "@/modules/deliverables/deliverable-module";
import { db } from "@/server/db";

export { createDeliverableModule } from "@/modules/deliverables/deliverable-module";
export type {
  AddRevisionNoteResult,
  CreateDeliverableResult,
  DeliverableActor,
  DeliverableError,
  DeliverableErrorCode,
  DeliverableModule,
  DeliverableModuleDeps,
  DeliverableOk,
  DeliverableRecord,
  DeliverableResult,
  PayoutRecord,
  ReviewDeliverableData,
  ReviewDeliverableResult,
  RevisionNoteRecord,
  SubmitDeliverableUrlResult,
  ToggleRevisionNoteResult,
  UpdateDeliverableResult,
} from "@/modules/deliverables/deliverable-module";
export type {
  CreateDeliverableInput,
  ReviewDeliverableInput,
  SubmitDeliverableUrlInput,
  UpdateDeliverableInput,
} from "@/modules/deliverables/schemas";

/** Default production Deliverable module wired to the singleton SQLite database. */
export const deliverableModule = createDeliverableModule({ db });
