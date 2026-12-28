import { SignJWT, jwtVerify } from "jose";
import { isValidUserRole } from "@/modules/auth/redirect";
import type { UserRole } from "@/server/db/schema";

export const SESSION_COOKIE_NAME = "dealforge_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const DEV_FALLBACK_SECRET =
  "dealforge-local-dev-secret-change-in-production-2026";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
}

export interface SessionTokenOptions {
  /** Override JWT signing secret (primarily for tests). */
  secret?: string;
}

export interface SignSessionTokenOptions extends SessionTokenOptions {
  /** JWT expiration expression or timestamp (defaults to `"7d"`). */
  expiresIn?: string | number;
}

function resolveJwtSecret(explicitSecret?: string): Uint8Array {
  if (explicitSecret !== undefined) {
    const trimmed = explicitSecret.trim();
    if (trimmed.length === 0) {
      throw new Error("Session token secret must be a non-empty string.");
    }
    return new TextEncoder().encode(trimmed);
  }

  const envSecret = (process.env.AUTH_SECRET ?? "").trim();
  if (envSecret.length > 0) {
    return new TextEncoder().encode(envSecret);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET environment variable must be set to a non-empty value in production."
    );
  }

  return new TextEncoder().encode(DEV_FALLBACK_SECRET);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Signs an HS256 JWT containing the verified session user claims.
 * Safe to invoke in both Edge and Node runtimes.
 */
export async function signSessionToken(
  user: SessionUser,
  options?: SignSessionTokenOptions
): Promise<string> {
  if (!isValidUserRole(user.role)) {
    throw new Error(`Invalid session user role: "${String(user.role)}"`);
  }

  const secret = resolveJwtSecret(options?.secret);

  return new SignJWT({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organization: user.organization,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(options?.expiresIn ?? "7d")
    .sign(secret);
}

/**
 * Verifies an HS256 session JWT and validates all required claims, including
 * runtime membership of `role` in DealForge's four-role model.
 * Throws if `AUTH_SECRET` is missing/empty in production; returns `null` for
 * invalid, tampered, expired, or malformed tokens.
 */
export async function verifySessionToken(
  token: string,
  options?: SessionTokenOptions
): Promise<SessionUser | null> {
  const secret = resolveJwtSecret(options?.secret);

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (
      !isNonEmptyString(payload.sub) ||
      !isNonEmptyString(payload.name) ||
      !isNonEmptyString(payload.email) ||
      !isValidUserRole(payload.role)
    ) {
      return null;
    }

    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      organization: isNonEmptyString(payload.organization)
        ? payload.organization
        : "DealForge",
    };
  } catch {
    return null;
  }
}
