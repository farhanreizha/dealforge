export {
  ACTIVITY_ACTIONS,
  recordActivityLog,
  type ActivityAction,
  type DbTransaction,
  type RecordActivityLogInput,
} from "@/modules/shared/audit";
export { generateEntityId } from "@/modules/shared/ids";
export {
  fail,
  flattenZodError,
  ok,
  validationFail,
  type ModuleActor,
  type ModuleError,
  type ModuleErrorCode,
  type ModuleFieldErrors,
  type ModuleOk,
  type ModuleResult,
} from "@/modules/shared/result";
export { httpUrlSchema, isoDateSchema } from "@/modules/shared/schemas";
