import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL ?? "file:./local.db";

const globalForDb = globalThis as unknown as {
  libsqlClient?: ReturnType<typeof createClient>;
};

export const libsqlClient =
  globalForDb.libsqlClient ??
  createClient({
    url: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.libsqlClient = libsqlClient;
}

/**
 * Shared Drizzle ORM instance backed by `@libsql/client`.
 * Note: `@libsql/client` enables SQLite `PRAGMA foreign_keys = ON` on every
 * connection by default, enforcing foreign keys and `ON DELETE CASCADE`.
 */
export const db = drizzle(libsqlClient, { schema });
export type DealForgeDb = typeof db;
