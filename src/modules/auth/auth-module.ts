import bcrypt from "bcryptjs";
import { and, asc, eq } from "drizzle-orm";
import { resolvePostAuthRedirect } from "@/modules/auth/redirect";
import { demoSwitchSchema, loginSchema } from "@/modules/auth/schemas";
import {
  fail,
  flattenZodError,
  ok,
  type ModuleError,
  type ModuleErrorCode,
  type ModuleOk,
  type ModuleResult,
} from "@/modules/shared";
import type { SessionUser } from "@/server/auth/token";
import type { DealForgeDb } from "@/server/db";
import { users, type UserRole } from "@/server/db/schema";

export type AuthErrorCode = ModuleErrorCode;
export type AuthError = ModuleError;
export type AuthOk<T> = ModuleOk<T>;
export type AuthResult<T> = ModuleResult<T>;

export type AuthSessionResult = AuthResult<{
  user: SessionUser;
  redirectTo: string;
}>;

export interface AuthModuleDeps {
  db: DealForgeDb;
  /** Evaluates whether 1-click demo role switching is enabled. */
  isDemoMode: () => boolean;
  /** Optional canonical demo account email per role, checked before fallback lookup. */
  demoAccountEmails?: Partial<Record<UserRole, string>>;
}

export interface AuthModule {
  /**
   * Verify email/password credentials against SQLite and resolve the safe post-login redirect.
   * Always returns a unified `UNAUTHORIZED` message for unknown emails and wrong passwords.
   */
  loginWithPassword(input: unknown): Promise<AuthSessionResult>;

  /**
   * Resolve a seeded demo account for `role` when demo mode is enabled and compute its safe redirect.
   * Prefers the pinned canonical demo email for `role` before falling back deterministically.
   */
  switchDemoRole(input: unknown): Promise<AuthSessionResult>;
}

function toSessionUser(row: typeof users.$inferSelect): SessionUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    organization: row.organization,
  };
}

export function createAuthModule(deps: AuthModuleDeps): AuthModule {
  const { db, isDemoMode, demoAccountEmails } = deps;

  return {
    async loginWithPassword(input) {
      const parsed = loginSchema.safeParse(input);
      if (!parsed.success) {
        const { fieldErrors } = flattenZodError(parsed.error);
        return fail(
          "VALIDATION_ERROR",
          "Enter a valid email address and a password of at least 6 characters.",
          fieldErrors
        );
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, parsed.data.email.toLowerCase()))
        .limit(1);

      if (!user) {
        return fail("UNAUTHORIZED", "Invalid email or password.");
      }

      const valid = await bcrypt.compare(
        parsed.data.password,
        user.passwordHash
      );
      if (!valid) {
        return fail("UNAUTHORIZED", "Invalid email or password.");
      }

      const sessionUser = toSessionUser(user);
      return ok({
        user: sessionUser,
        redirectTo: resolvePostAuthRedirect(sessionUser.role, parsed.data.next),
      });
    },

    async switchDemoRole(input) {
      if (!isDemoMode()) {
        return fail("FORBIDDEN", "Demo mode is disabled.");
      }

      const parsed = demoSwitchSchema.safeParse(input);
      if (!parsed.success) {
        const { fieldErrors } = flattenZodError(parsed.error);
        return fail("VALIDATION_ERROR", "Invalid demo role selected.", fieldErrors);
      }

      const canonicalEmail = demoAccountEmails?.[parsed.data.role]?.toLowerCase();
      let matched: typeof users.$inferSelect | undefined;

      if (canonicalEmail) {
        const [pinned] = await db
          .select()
          .from(users)
          .where(
            and(
              eq(users.role, parsed.data.role),
              eq(users.email, canonicalEmail)
            )
          )
          .limit(1);
        matched = pinned;
      }

      if (!matched) {
        const [fallback] = await db
          .select()
          .from(users)
          .where(eq(users.role, parsed.data.role))
          .orderBy(asc(users.createdAt), asc(users.id))
          .limit(1);
        matched = fallback;
      }

      if (!matched) {
        return fail(
          "NOT_FOUND",
          "Demo account is not seeded. Run npm run db:seed or contact the workspace admin."
        );
      }

      const sessionUser = toSessionUser(matched);
      return ok({
        user: sessionUser,
        redirectTo: resolvePostAuthRedirect(sessionUser.role, parsed.data.next),
      });
    },
  };
}
