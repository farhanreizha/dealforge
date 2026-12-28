import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ROLE_HOME_PATH, ROLE_LABELS } from "@/modules/auth/redirect";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "@/server/auth/token";
import type { UserRole } from "@/server/db/schema";

export {
  ROLE_HOME_PATH,
  ROLE_LABELS,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
};
export type { SessionUser };

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Reads and verifies the current stateless JWT session cookie.
 * Note: verification is stateless (no DB round-trip per request).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireSessionUser(
  allowedRoles?: UserRole[]
): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect(ROLE_HOME_PATH[user.role]);
  }
  return user;
}
