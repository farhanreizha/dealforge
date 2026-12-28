import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import type { DealForgeDb } from "@/server/db";
import * as schema from "@/server/db/schema";

const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT 'DealForge',
    avatar_url TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE creator_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    niche TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    youtube_channel_id TEXT,
    youtube_handle TEXT,
    subscriber_count INTEGER NOT NULL DEFAULT 0,
    avg_views INTEGER NOT NULL DEFAULT 0,
    engagement_rate REAL NOT NULL DEFAULT 0,
    rate_card_json TEXT NOT NULL DEFAULT '{}',
    last_synced_at TEXT
  );`,
  `CREATE TABLE campaigns (
    id TEXT PRIMARY KEY NOT NULL,
    brand_admin_id TEXT NOT NULL REFERENCES users(id),
    brand_name TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    brief TEXT NOT NULL,
    total_budget INTEGER NOT NULL,
    spent_budget INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'open',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE deals (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    creator_id TEXT NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    pitch_summary TEXT NOT NULL,
    agreed_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    return_reason TEXT,
    media_kit_snapshot_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE documents (
    id TEXT PRIMARY KEY NOT NULL,
    deal_id TEXT NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL,
    doc_number TEXT NOT NULL UNIQUE,
    verify_hash TEXT NOT NULL UNIQUE,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    issued_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX documents_deal_type_uniq ON documents (deal_id, doc_type);`,
  `CREATE TABLE deliverables (
    id TEXT PRIMARY KEY NOT NULL,
    deal_id TEXT NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    draft_url TEXT,
    live_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    due_date TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE revision_notes (
    id TEXT PRIMARY KEY NOT NULL,
    deliverable_id TEXT NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL REFERENCES users(id),
    timestamp_ref TEXT NOT NULL DEFAULT '00:00',
    comment TEXT NOT NULL,
    is_resolved INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE payouts (
    id TEXT PRIMARY KEY NOT NULL,
    deal_id TEXT NOT NULL UNIQUE REFERENCES deals(id) ON DELETE CASCADE,
    finance_id TEXT REFERENCES users(id),
    gross_amount INTEGER NOT NULL,
    tax_amount INTEGER NOT NULL DEFAULT 0,
    net_amount INTEGER NOT NULL,
    proof_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    paid_at TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE activity_logs (
    id TEXT PRIMARY KEY NOT NULL,
    deal_id TEXT NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    actor_id TEXT NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    summary TEXT NOT NULL,
    payload_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );`,
];

export interface TestDbContext {
  client: Client;
  db: DealForgeDb;
  close: () => void;
}

export async function createTestDb(): Promise<TestDbContext> {
  const client = createClient({ url: ":memory:" });
  for (const statement of SCHEMA_STATEMENTS) {
    await client.execute(statement);
  }
  const db = drizzle(client, { schema }) as DealForgeDb;
  return {
    client,
    db,
    close: () => client.close(),
  };
}
