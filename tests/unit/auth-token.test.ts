import { SignJWT } from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "@/server/auth/token";
import type { UserRole } from "@/server/db/schema";

const TEST_SECRET = "test-dealforge-jwt-secret-32-chars-minimum";

const SAMPLE_USER: SessionUser = {
  id: "usr_creator_1",
  name: "Raka Pratama",
  email: "creator@dealforge.dev",
  role: "creator",
  organization: "RakaTech Studio",
};

describe("Session Token Seam (signSessionToken / verifySessionToken)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("round-trips a valid session user through HS256 JWT signing", async () => {
    const token = await signSessionToken(SAMPLE_USER, { secret: TEST_SECRET });
    const verified = await verifySessionToken(token, { secret: TEST_SECRET });

    expect(verified).toEqual(SAMPLE_USER);
  });

  it("rejects tampered tokens, wrong secrets, malformed strings, and expired tokens", async () => {
    const token = await signSessionToken(SAMPLE_USER, { secret: TEST_SECRET });
    const tampered = `${token.slice(0, -4)}AAAA`;

    expect(
      await verifySessionToken(tampered, { secret: TEST_SECRET })
    ).toBeNull();
    expect(
      await verifySessionToken(token, { secret: "different-secret-value" })
    ).toBeNull();
    expect(
      await verifySessionToken("not-a-jwt", { secret: TEST_SECRET })
    ).toBeNull();

    const expiredToken = await signSessionToken(SAMPLE_USER, {
      secret: TEST_SECRET,
      expiresIn: Math.floor(Date.now() / 1000) - 60,
    });
    expect(
      await verifySessionToken(expiredToken, { secret: TEST_SECRET })
    ).toBeNull();
  });

  it("pins HS256 and rejects tokens signed with other symmetric algorithms", async () => {
    const hs384Token = await new SignJWT({
      sub: SAMPLE_USER.id,
      name: SAMPLE_USER.name,
      email: SAMPLE_USER.email,
      role: SAMPLE_USER.role,
      organization: SAMPLE_USER.organization,
    })
      .setProtectedHeader({ alg: "HS384" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(TEST_SECRET));

    expect(
      await verifySessionToken(hs384Token, { secret: TEST_SECRET })
    ).toBeNull();
  });

  it("rejects signed tokens containing unknown or invalid roles or blank required claims", async () => {
    const key = new TextEncoder().encode(TEST_SECRET);

    const unknownRoleToken = await new SignJWT({
      sub: SAMPLE_USER.id,
      name: SAMPLE_USER.name,
      email: SAMPLE_USER.email,
      role: "superadmin",
      organization: SAMPLE_USER.organization,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(key);

    const protoRoleToken = await new SignJWT({
      sub: SAMPLE_USER.id,
      name: SAMPLE_USER.name,
      email: SAMPLE_USER.email,
      role: "toString",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(key);

    const blankEmailToken = await new SignJWT({
      sub: SAMPLE_USER.id,
      name: SAMPLE_USER.name,
      email: "   ",
      role: "creator",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(key);

    expect(
      await verifySessionToken(unknownRoleToken, { secret: TEST_SECRET })
    ).toBeNull();
    expect(
      await verifySessionToken(protoRoleToken, { secret: TEST_SECRET })
    ).toBeNull();
    expect(
      await verifySessionToken(blankEmailToken, { secret: TEST_SECRET })
    ).toBeNull();
  });

  it("defaults organization to DealForge when the claim is omitted or blank", async () => {
    const token = await new SignJWT({
      sub: SAMPLE_USER.id,
      name: SAMPLE_USER.name,
      email: SAMPLE_USER.email,
      role: SAMPLE_USER.role,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(TEST_SECRET));

    const verified = await verifySessionToken(token, { secret: TEST_SECRET });
    expect(verified?.organization).toBe("DealForge");
  });

  it("throws when signing with an invalid role or empty explicit secret", async () => {
    await expect(
      signSessionToken(
        { ...SAMPLE_USER, role: "invalid_role" as UserRole },
        { secret: TEST_SECRET }
      )
    ).rejects.toThrow(/Invalid session user role/i);

    await expect(
      signSessionToken(SAMPLE_USER, { secret: "   " })
    ).rejects.toThrow(/non-empty/i);
  });

  it("fails closed in production when AUTH_SECRET is missing or whitespace", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "");

    await expect(signSessionToken(SAMPLE_USER)).rejects.toThrow(/AUTH_SECRET/);
    await expect(verifySessionToken("any.token.here")).rejects.toThrow(
      /AUTH_SECRET/
    );

    vi.stubEnv("AUTH_SECRET", "   ");
    await expect(signSessionToken(SAMPLE_USER)).rejects.toThrow(/AUTH_SECRET/);

    vi.stubEnv("AUTH_SECRET", TEST_SECRET);
    const token = await signSessionToken(SAMPLE_USER);
    expect(await verifySessionToken(token)).toEqual(SAMPLE_USER);
  });

  it("falls back safely in development when AUTH_SECRET is empty or whitespace instead of throwing on a 0-byte key", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_SECRET", "");

    const token = await signSessionToken(SAMPLE_USER);
    expect(await verifySessionToken(token)).toEqual(SAMPLE_USER);
    expect(
      await verifySessionToken(token, { secret: TEST_SECRET })
    ).toBeNull();

    vi.stubEnv("AUTH_SECRET", "   ");
    const wsToken = await signSessionToken(SAMPLE_USER);
    expect(await verifySessionToken(wsToken)).toEqual(SAMPLE_USER);
  });
});
