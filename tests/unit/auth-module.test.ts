import bcrypt from "bcryptjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAuthModule } from "@/modules/auth";
import { users } from "@/server/db/schema";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

describe("Auth module (in-memory SQLite)", () => {
  let ctx: TestDbContext;
  let validHash: string;

  beforeEach(async () => {
    ctx = await createTestDb();
    validHash = await bcrypt.hash("dealforge123", 4);

    await ctx.db.insert(users).values([
      {
        id: "usr_creator_real",
        name: "Real Early Creator",
        email: "real-creator@example.com",
        passwordHash: validHash,
        role: "creator",
        organization: "Real Studio",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "usr_creator_demo",
        name: "Raka Pratama",
        email: "creator@dealforge.dev",
        passwordHash: validHash,
        role: "creator",
        organization: "Raka Tech Studio",
        createdAt: "2026-01-02T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
      {
        id: "usr_finance_demo",
        name: "Sinta Maharani",
        email: "finance@dealforge.dev",
        passwordHash: validHash,
        role: "finance",
        organization: "KopiKinetik Finance",
        createdAt: "2026-01-02T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ]);
  });

  afterEach(() => {
    ctx.close();
  });

  it("authenticates valid credentials with trimmed case-insensitive email, omits passwordHash, and resolves safe redirects", async () => {
    const auth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => false,
    });

    const result = await auth.loginWithPassword({
      email: "  Creator@DealForge.dev  ",
      password: "dealforge123",
      next: "/deals/deal_1",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.redirectTo).toBe("/deals/deal_1");
    expect(result.data.user).toEqual({
      id: "usr_creator_demo",
      name: "Raka Pratama",
      email: "creator@dealforge.dev",
      role: "creator",
      organization: "Raka Tech Studio",
    });
    expect("passwordHash" in result.data.user).toBe(false);

    // Unauthorized or external `next` falls back to role home
    const fallback = await auth.loginWithPassword({
      email: "creator@dealforge.dev",
      password: "dealforge123",
      next: "/finance",
    });
    expect(fallback.ok && fallback.data.redirectTo).toBe("/creator");
  });

  it("validates login payloads and returns a unified 401 message for unknown emails and wrong passwords", async () => {
    const auth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => false,
    });

    const invalid = await auth.loginWithPassword({
      email: "not-an-email",
      password: "123",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.code).toBe("VALIDATION_ERROR");
      expect(invalid.details?.email).toBeDefined();
      expect(invalid.details?.password).toBeDefined();
    }

    const unknownUser = await auth.loginWithPassword({
      email: "nobody@dealforge.dev",
      password: "dealforge123",
    });
    const wrongPassword = await auth.loginWithPassword({
      email: "creator@dealforge.dev",
      password: "wrong-password",
    });

    expect(unknownUser).toEqual({
      ok: false,
      code: "UNAUTHORIZED",
      message: "Invalid email or password.",
    });
    expect(wrongPassword).toEqual(unknownUser);
  });

  it("gates demo role switching on isDemoMode, validates roles, and reports unseeded roles as NOT_FOUND", async () => {
    const disabledAuth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => false,
    });
    expect(
      await disabledAuth.switchDemoRole({ role: "creator" })
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });

    const enabledAuth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => true,
    });
    expect(
      await enabledAuth.switchDemoRole({ role: "superadmin" })
    ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });

    // brand_admin is not seeded in this test DB -> NOT_FOUND
    expect(
      await enabledAuth.switchDemoRole({ role: "brand_admin" })
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });

  it("pins canonical demo account emails over earlier real users and falls back deterministically when unpinned", async () => {
    const pinnedAuth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => true,
      demoAccountEmails: {
        creator: "creator@dealforge.dev",
      },
    });

    const pinned = await pinnedAuth.switchDemoRole({
      role: "creator",
      next: "/deals/deal_99",
    });
    expect(pinned.ok).toBe(true);
    if (!pinned.ok) return;
    expect(pinned.data.user.id).toBe("usr_creator_demo");
    expect(pinned.data.redirectTo).toBe("/deals/deal_99");

    // Without canonical email pinning, deterministic ordering picks the earliest created user
    const unpinnedAuth = createAuthModule({
      db: ctx.db,
      isDemoMode: () => true,
    });
    const fallback = await unpinnedAuth.switchDemoRole({ role: "creator" });
    expect(fallback.ok && fallback.data.user.id).toBe("usr_creator_real");
  });
});
