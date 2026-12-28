import { z } from "zod";
import type { SessionUser } from "@/server/auth/token";

export type ModuleErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export type ModuleFieldErrors = Record<string, string[] | undefined>;

export interface ModuleError {
  ok: false;
  code: ModuleErrorCode;
  message: string;
  details?: ModuleFieldErrors;
}

export interface ModuleOk<T> {
  ok: true;
  data: T;
}

export type ModuleResult<T> = ModuleOk<T> | ModuleError;

/**
 * Minimal caller identity required by domain write modules.
 * `SessionUser` is structurally assignable without conversion.
 */
export type ModuleActor = Pick<SessionUser, "id" | "name" | "role">;

export function ok<T>(data: T): ModuleOk<T> {
  return { ok: true, data };
}

export function fail(
  code: ModuleErrorCode,
  message: string,
  details?: ModuleFieldErrors
): ModuleError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

export function flattenZodError(error: z.ZodError): {
  formErrors: string[];
  fieldErrors: ModuleFieldErrors;
} {
  const flattened = z.flattenError(error);
  return {
    formErrors: flattened.formErrors,
    fieldErrors: flattened.fieldErrors as ModuleFieldErrors,
  };
}

export function validationFail(
  error: z.ZodError,
  fallbackMessage = "Validation failed"
): ModuleError {
  const { formErrors, fieldErrors } = flattenZodError(error);
  return fail("VALIDATION_ERROR", formErrors[0] ?? fallbackMessage, fieldErrors);
}
