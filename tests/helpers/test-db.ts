import { createClient, type Client } from "@libsql/client";
import {
  generateSQLiteDrizzleJson,
  generateSQLiteMigration,
} from "drizzle-kit/api";
import { drizzle } from "drizzle-orm/libsql";
import type { DealForgeDb } from "@/server/db";
import * as schema from "@/server/db/schema";

let cachedSchemaStatements: Promise<string[]> | null = null;

/**
 * Generates SQLite DDL directly from `src/server/db/schema.ts` once per worker,
 * guaranteeing zero schema drift between production tables and `:memory:` tests.
 */
function getSchemaStatements(): Promise<string[]> {
  if (!cachedSchemaStatements) {
    cachedSchemaStatements = (async () => {
      const [emptySnapshot, currentSnapshot] = await Promise.all([
        generateSQLiteDrizzleJson({}),
        generateSQLiteDrizzleJson(schema),
      ]);
      return generateSQLiteMigration(emptySnapshot, currentSnapshot);
    })();
  }
  return cachedSchemaStatements;
}

export interface TestDbContext {
  client: Client;
  db: DealForgeDb;
  close: () => void;
}

export async function createTestDb(): Promise<TestDbContext> {
  const statements = await getSchemaStatements();
  const client = createClient({ url: ":memory:" });
  await client.execute("PRAGMA foreign_keys = ON;");
  for (const statement of statements) {
    await client.execute(statement);
  }
  const db = drizzle(client, { schema }) as DealForgeDb;
  return {
    client,
    db,
    close: () => client.close(),
  };
}
