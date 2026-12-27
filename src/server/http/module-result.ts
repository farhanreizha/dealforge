import { NextResponse } from "next/server";

export type ModuleErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export type ModuleResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code: ModuleErrorCode;
      message: string;
      details?: Record<string, string[] | undefined>;
    };

const ERROR_STATUS: Record<ModuleErrorCode, number> = {
  UNAUTHORIZED: 401,
  VALIDATION_ERROR: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

export function moduleResultToResponse<T>(
  result: ModuleResult<T>,
  okStatus = 200
): NextResponse {
  if (result.ok) {
    return NextResponse.json(result.data, { status: okStatus });
  }
  return NextResponse.json(
    result.details
      ? { error: result.message, details: result.details }
      : { error: result.message },
    { status: ERROR_STATUS[result.code] }
  );
}
