import { createDocumentModule } from "@/modules/documents/document-module";
import { db } from "@/server/db";

export {
  createDocumentModule,
  issueDocumentInTx,
} from "@/modules/documents/document-module";
export type {
  DocumentActor,
  DocumentError,
  DocumentErrorCode,
  DocumentModule,
  DocumentModuleDeps,
  DocumentOk,
  DocumentRecord,
  DocumentResult,
  DocumentTx,
  IssueDocumentInTxInput,
  IssueDocumentResult,
  RenderDocumentPdfResult,
  VerifiedDocumentRecord,
} from "@/modules/documents/document-module";
export type {
  VerificationFinancials,
  VerificationPayoutInput,
} from "@/modules/documents/verification";

/** Default production Document module wired to the singleton SQLite database. */
export const documentModule = createDocumentModule({ db });
