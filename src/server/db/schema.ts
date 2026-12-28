import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const USER_ROLES = [
  "creator",
  "campaign_manager",
  "brand_admin",
  "finance",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CAMPAIGN_STATUSES = ["open", "closed", "archived"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const DEAL_STATUSES = [
  "draft",
  "submitted",
  "returned",
  "active",
  "ready_for_finance",
  "paid",
  "rejected",
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export const DELIVERABLE_TYPES = [
  "youtube_video",
  "reels",
  "tiktok",
  "story",
  "blog",
] as const;
export type DeliverableType = (typeof DELIVERABLE_TYPES)[number];

export const DELIVERABLE_STATUSES = [
  "pending",
  "in_review",
  "revision_requested",
  "approved",
  "live_verified",
] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

export const DOCUMENT_TYPES = ["mou", "invoice"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const PAYOUT_STATUSES = ["pending", "invoiced", "paid"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<UserRole>().notNull(),
  organization: text("organization").notNull().default("DealForge"),
  avatarUrl: text("avatar_url"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const creatorProfiles = sqliteTable("creator_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  niche: text("niche").notNull(),
  bio: text("bio").notNull().default(""),
  youtubeChannelId: text("youtube_channel_id"),
  youtubeHandle: text("youtube_handle"),
  subscriberCount: integer("subscriber_count").notNull().default(0),
  avgViews: integer("avg_views").notNull().default(0),
  engagementRate: real("engagement_rate").notNull().default(0),
  rateCardJson: text("rate_card_json").notNull().default("{}"),
  lastSyncedAt: text("last_synced_at"),
});

export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey(),
  brandAdminId: text("brand_admin_id")
    .notNull()
    .references(() => users.id),
  brandName: text("brand_name").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  brief: text("brief").notNull(),
  totalBudget: integer("total_budget").notNull(),
  spentBudget: integer("spent_budget").notNull().default(0),
  status: text("status").$type<CampaignStatus>().notNull().default("open"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  createdAt: text("created_at").notNull(),
});

export const deals = sqliteTable("deals", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  creatorId: text("creator_id")
    .notNull()
    .references(() => users.id),
  title: text("title").notNull(),
  pitchSummary: text("pitch_summary").notNull(),
  agreedAmount: integer("agreed_amount").notNull(),
  status: text("status").$type<DealStatus>().notNull().default("draft"),
  returnReason: text("return_reason"),
  mediaKitSnapshotJson: text("media_kit_snapshot_json").notNull().default("{}"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const deliverables = sqliteTable("deliverables", {
  id: text("id").primaryKey(),
  dealId: text("deal_id")
    .notNull()
    .references(() => deals.id, { onDelete: "cascade" }),
  type: text("type").$type<DeliverableType>().notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  draftUrl: text("draft_url"),
  liveUrl: text("live_url"),
  status: text("status").$type<DeliverableStatus>().notNull().default("pending"),
  dueDate: text("due_date").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const revisionNotes = sqliteTable("revision_notes", {
  id: text("id").primaryKey(),
  deliverableId: text("deliverable_id")
    .notNull()
    .references(() => deliverables.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id),
  timestampRef: text("timestamp_ref").notNull().default("00:00"),
  comment: text("comment").notNull(),
  isResolved: integer("is_resolved", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    dealId: text("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    docType: text("doc_type").$type<DocumentType>().notNull(),
    docNumber: text("doc_number").notNull().unique(),
    verifyHash: text("verify_hash").notNull().unique(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    issuedAt: text("issued_at").notNull(),
  },
  (table) => [
    uniqueIndex("documents_deal_type_uniq").on(table.dealId, table.docType),
  ]
);

export const payouts = sqliteTable("payouts", {
  id: text("id").primaryKey(),
  dealId: text("deal_id")
    .notNull()
    .unique()
    .references(() => deals.id, { onDelete: "cascade" }),
  financeId: text("finance_id").references(() => users.id),
  grossAmount: integer("gross_amount").notNull(),
  taxAmount: integer("tax_amount").notNull().default(0),
  netAmount: integer("net_amount").notNull(),
  proofUrl: text("proof_url"),
  status: text("status").$type<PayoutStatus>().notNull().default("pending"),
  paidAt: text("paid_at"),
  createdAt: text("created_at").notNull(),
});

export const activityLogs = sqliteTable("activity_logs", {
  id: text("id").primaryKey(),
  dealId: text("deal_id")
    .notNull()
    .references(() => deals.id, { onDelete: "cascade" }),
  actorId: text("actor_id")
    .notNull()
    .references(() => users.id),
  action: text("action").notNull(),
  summary: text("summary").notNull(),
  payloadJson: text("payload_json").notNull().default("{}"),
  createdAt: text("created_at").notNull(),
});
