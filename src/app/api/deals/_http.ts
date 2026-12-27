import { NextResponse } from "next/server";
import type { DealErrorCode, DealResult } from "@/modules/deals";

const ERROR_STATUS: Record<DealErrorCode, number> = {
  UNAUTHORIZED: 401,
  VALIDATION_ERROR: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

export function dealResultToResponse<T>(
  result: DealResult<T>,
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
