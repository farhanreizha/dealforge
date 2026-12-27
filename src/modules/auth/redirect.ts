import type { UserRole } from "@/server/db/schema";

export const ROLE_ROUTE_MAP: Record<string, UserRole[]> = {
  "/creator": ["creator"],
  "/manager": ["campaign_manager"],
  "/brand": ["brand_admin"],
  "/finance": ["finance"],
  "/deals": ["creator", "campaign_manager", "brand_admin", "finance"],
};

const ROLE_HOME_PATHS: Record<UserRole, string> = {
  creator: "/creator",
  campaign_manager: "/manager",
  brand_admin: "/brand",
  finance: "/finance",
};

/**
 * Validates a user-supplied post-login redirect target so only safe,
 * same-origin relative paths (never protocol-relative or `/login` loops) pass.
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined
): string | null {
  if (!rawNext) return null;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/[\r\n\t]/.test(trimmed)) return null;

  const pathname = trimmed.split("?")[0].split("#")[0];
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return null;
  }
  if (pathname.startsWith("/api/")) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves the post-authentication destination for `role`.
 * Honors a safe `next` path if the role is allowed to access it;
 * otherwise falls back to the role's home dashboard.
 */
export function resolvePostAuthRedirect(
  role: UserRole,
  rawNext?: string | null
): string {
  const safeNext = sanitizeNextPath(rawNext);
  if (!safeNext) {
    return ROLE_HOME_PATHS[role];
  }

  const pathname = safeNext.split("?")[0].split("#")[0];
  const matchedPrefix = Object.keys(ROLE_ROUTE_MAP).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (matchedPrefix) {
    const allowedRoles = ROLE_ROUTE_MAP[matchedPrefix];
    return allowedRoles.includes(role) ? safeNext : ROLE_HOME_PATHS[role];
  }

  return safeNext;
}
