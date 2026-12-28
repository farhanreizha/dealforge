import { DEMO_ROLE_ACCOUNTS } from "@/lib/demo-constants";
import { createAuthModule } from "@/modules/auth/auth-module";
import { db } from "@/server/db";
import type { UserRole } from "@/server/db/schema";

export { createAuthModule } from "@/modules/auth/auth-module";
export type {
  AuthError,
  AuthErrorCode,
  AuthModule,
  AuthModuleDeps,
  AuthOk,
  AuthResult,
  AuthSessionResult,
} from "@/modules/auth/auth-module";
export type { DemoSwitchInput, LoginInput } from "@/modules/auth/schemas";

const CANONICAL_DEMO_EMAILS: Partial<Record<UserRole, string>> =
  Object.fromEntries(
    DEMO_ROLE_ACCOUNTS.map((account) => [account.role, account.email])
  );

/** Default production Auth module wired to SQLite and dynamic NEXT_PUBLIC_DEMO_MODE. */
export const authModule = createAuthModule({
  db,
  isDemoMode: () => process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  demoAccountEmails: CANONICAL_DEMO_EMAILS,
});
