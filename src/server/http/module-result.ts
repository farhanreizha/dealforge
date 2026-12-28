import { NextResponse } from "next/server";
import type { ModuleErrorCode, ModuleResult } from "@/modules/shared/result";

export type { ModuleErrorCode, ModuleResult };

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

export function sanitizeDownloadFilename(filename: string): string {
  const cleaned = filename
    .replace(/[\r\n"\\/:*?<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > 0 ? cleaned : "download";
}

export function binaryResultToResponse<
  T extends { buffer: Uint8Array; filename: string },
>(result: ModuleResult<T>, options: { contentType: string }): NextResponse {
  if (!result.ok) {
    return moduleResultToResponse(result);
  }

  const safeFilename = sanitizeDownloadFilename(result.data.filename);
  return new NextResponse(Buffer.from(result.data.buffer), {
    status: 200,
    headers: {
      "Content-Type": options.contentType,
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Parses an optional JSON body: empty text yields `{}`, valid JSON yields its
 * parsed value, and malformed JSON yields `null` so schema validation rejects it.
 */
export async function parseOptionalJsonBody(request: Request): Promise<unknown> {
  const raw = await request.text();
  if (raw.trim().length === 0) {
    return {};
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical public origin for generated verification QR links.
 * Requires `NEXT_PUBLIC_APP_URL` in production so spoofed Host headers or internal
 * proxy origins cannot leak into issued documents.
 */
export function resolvePublicAppBaseUrl(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (configured.length > 0) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXT_PUBLIC_APP_URL environment variable must be set in production."
    );
  }
  return new URL(request.url).origin;
}
