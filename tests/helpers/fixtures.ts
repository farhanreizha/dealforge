import type { DealForgeDb } from "@/server/db";
import {
  activityLogs,
  campaigns,
  creatorProfiles,
  deals,
  deliverables,
  documents,
  payouts,
  revisionNotes,
  users,
  type UserRole,
} from "@/server/db/schema";

export const DEFAULT_TEST_NOW = "2026-06-28T09:00:00.000Z";

export interface TestActorFixture {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  organization: string;
}

export const TEST_ACTORS = {
  creator: {
    id: "usr_creator_1",
    name: "Raka Tech",
    role: "creator",
    email: "creator1@dealforge.dev",
    organization: "Raka Media Studio",
  },
  otherCreator: {
    id: "usr_creator_2",
    name: "Sinta Lifestyle",
    role: "creator",
    email: "creator2@dealforge.dev",
    organization: "Sinta Creative",
  },
  manager: {
    id: "usr_manager_1",
    name: "Dina Manager",
    role: "campaign_manager",
    email: "manager@dealforge.dev",
    organization: "DealForge",
  },
  brandAdmin: {
    id: "usr_brand_1",
    name: "Nadia Brand",
    role: "brand_admin",
    email: "brand@dealforge.dev",
    organization: "DealForge",
  },
  otherBrandAdmin: {
    id: "usr_brand_2",
    name: "Rina Brand",
    role: "brand_admin",
    email: "brand2@dealforge.dev",
    organization: "DealForge",
  },
  finance: {
    id: "usr_finance_1",
    name: "Budi Finance",
    role: "finance",
    email: "finance@dealforge.dev",
    organization: "DealForge",
  },
} as const satisfies Record<string, TestActorFixture>;

export async function seedUsers(
  db: DealForgeDb,
  actors: readonly TestActorFixture[],
  options?: { passwordHash?: string; now?: string }
): Promise<void> {
  const now = options?.now ?? DEFAULT_TEST_NOW;
  const passwordHash = options?.passwordHash ?? "secret-bcrypt-hash";

  await db.insert(users).values(
    actors.map((actor) => ({
      id: actor.id,
      name: actor.name,
      email: actor.email,
      passwordHash,
      role: actor.role,
      organization: actor.organization,
      createdAt: now,
      updatedAt: now,
    }))
  );
}

export async function seedCreatorProfile(
  db: DealForgeDb,
  overrides: Partial<typeof creatorProfiles.$inferInsert> & { userId: string }
): Promise<void> {
  await db.insert(creatorProfiles).values({
    id: overrides.id ?? `prof_${overrides.userId}`,
    niche: "Tech & Productivity",
    bio: "",
    youtubeHandle: "@rakatech",
    subscriberCount: 250_000,
    avgViews: 42_000,
    engagementRate: 5.4,
    ...overrides,
  });
}

export async function seedCampaign(
  db: DealForgeDb,
  overrides: Partial<typeof campaigns.$inferInsert> & {
    id: string;
    brandAdminId: string;
  }
): Promise<void> {
  await db.insert(campaigns).values({
    brandName: "Kinetix",
    title: "Q2 Mechanical Keyboard Launch",
    category: "Tech",
    brief: "Dedicated YouTube review highlighting latency and build quality.",
    totalBudget: 20_000_000,
    spentBudget: 0,
    status: "open",
    startDate: "2026-06-01",
    endDate: "2026-07-01",
    createdAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedDeal(
  db: DealForgeDb,
  overrides: Partial<typeof deals.$inferInsert> & {
    id: string;
    code: string;
    campaignId: string;
    creatorId: string;
  }
): Promise<void> {
  await db.insert(deals).values({
    title: `Deal ${overrides.code}`,
    pitchSummary: "Sponsorship proposal summary.",
    agreedAmount: 10_000_000,
    status: "active",
    createdAt: DEFAULT_TEST_NOW,
    updatedAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedDeliverable(
  db: DealForgeDb,
  overrides: Partial<typeof deliverables.$inferInsert> & {
    id: string;
    dealId: string;
  }
): Promise<void> {
  await db.insert(deliverables).values({
    type: "youtube_video",
    title: "Dedicated Review Video",
    description: "",
    status: "pending",
    dueDate: "2026-07-01",
    updatedAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedRevisionNote(
  db: DealForgeDb,
  overrides: Partial<typeof revisionNotes.$inferInsert> & {
    id: string;
    deliverableId: string;
    authorId: string;
  }
): Promise<void> {
  await db.insert(revisionNotes).values({
    timestampRef: "01:15",
    comment: "Clarify the warranty.",
    isResolved: false,
    createdAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedDocument(
  db: DealForgeDb,
  overrides: Partial<typeof documents.$inferInsert> & {
    id: string;
    dealId: string;
    docType: "mou" | "invoice";
    docNumber: string;
    verifyHash: string;
  }
): Promise<void> {
  await db.insert(documents).values({
    metadataJson: "{}",
    issuedAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedPayout(
  db: DealForgeDb,
  overrides: Partial<typeof payouts.$inferInsert> & {
    id: string;
    dealId: string;
    grossAmount: number;
    taxAmount: number;
    netAmount: number;
  }
): Promise<void> {
  await db.insert(payouts).values({
    financeId: null,
    proofUrl: null,
    status: "pending",
    paidAt: null,
    createdAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}

export async function seedActivityLog(
  db: DealForgeDb,
  overrides: Partial<typeof activityLogs.$inferInsert> & {
    id: string;
    dealId: string;
    actorId: string;
    action: string;
    summary: string;
  }
): Promise<void> {
  await db.insert(activityLogs).values({
    payloadJson: "{}",
    createdAt: DEFAULT_TEST_NOW,
    ...overrides,
  });
}
