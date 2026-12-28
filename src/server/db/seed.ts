import bcrypt from "bcryptjs";
import { db } from "./index";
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
} from "./schema";

async function seed() {
  console.log("Seeding DealForge local SQLite database...");

  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash("dealforge123", 10);

  const demoUsers = [
    {
      id: "user_creator_1",
      name: "Raka Pratama",
      email: "creator@dealforge.dev",
      passwordHash,
      role: "creator" as const,
      organization: "Raka Tech Studio",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "user_manager_1",
      name: "Nadia Kusuma",
      email: "manager@dealforge.dev",
      passwordHash,
      role: "campaign_manager" as const,
      organization: "NovaPulse Agency",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "user_brand_1",
      name: "Dimas Wijaya",
      email: "brand@dealforge.dev",
      passwordHash,
      role: "brand_admin" as const,
      organization: "KopiKinetik Indonesia",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "user_finance_1",
      name: "Sinta Maharani",
      email: "finance@dealforge.dev",
      passwordHash,
      role: "finance" as const,
      organization: "KopiKinetik Finance",
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const user of demoUsers) {
    await db.insert(users).values(user).onConflictDoNothing();
  }

  await db
    .insert(creatorProfiles)
    .values({
      id: "cp_creator_1",
      userId: "user_creator_1",
      niche: "Tech & Productivity",
      bio: "Review gadget, setup meja kerja, dan workflow produktivitas untuk developer & kreator Indonesia.",
      youtubeChannelId: "UC_DEALFORGE_DEMO_01",
      youtubeHandle: "@rakatechstudio",
      subscriberCount: 184500,
      avgViews: 42800,
      engagementRate: 6.4,
      rateCardJson: JSON.stringify({
        youtube_video: 18000000,
        reels: 6500000,
        tiktok: 5500000,
        story: 2500000,
      }),
      lastSyncedAt: now,
    })
    .onConflictDoNothing();

  const demoCampaigns = [
    {
      id: "cmp_1",
      brandAdminId: "user_brand_1",
      brandName: "KopiKinetik Indonesia",
      title: "Launch Cold Brew Focus Series Q1",
      category: "Food & Beverage / Lifestyle",
      brief:
        "Memperkenalkan varian Cold Brew Focus untuk pekerja kreatif & developer. Fokus pada storytelling deep-work session, visual clean, dan CTA promo code.",
      totalBudget: 150000000,
      spentBudget: 24500000,
      status: "open" as const,
      startDate: "2026-01-10",
      endDate: "2026-03-31",
      createdAt: now,
    },
    {
      id: "cmp_2",
      brandAdminId: "user_brand_1",
      brandName: "Kinetik Gear",
      title: "Mechanical Desk Setup Challenge",
      category: "Tech & Desk Setup",
      brief:
        "Kolaborasi konten unboxing & review keyboard wireless low-profile selama 7 hari pemakaian kerja nyata.",
      totalBudget: 95000000,
      spentBudget: 18000000,
      status: "open" as const,
      startDate: "2026-02-01",
      endDate: "2026-04-30",
      createdAt: now,
    },
  ];

  for (const c of demoCampaigns) {
    await db.insert(campaigns).values(c).onConflictDoNothing();
  }

  const mediaKitSnapshot = JSON.stringify({
    youtubeHandle: "@rakatechstudio",
    subscriberCount: 184500,
    avgViews: 42800,
    engagementRate: 6.4,
    capturedAt: now,
  });

  const demoDeals = [
    {
      id: "deal_1",
      code: "DF-2026-001",
      campaignId: "cmp_1",
      creatorId: "user_creator_1",
      title: "Deep Work Routine + Cold Brew Integration",
      pitchSummary:
        "1x Dedicated YouTube Integration (60-90 detik) + 1x IG Reels behind-the-scenes setup kerja.",
      agreedAmount: 24500000,
      status: "active" as const,
      returnReason: null,
      mediaKitSnapshotJson: mediaKitSnapshot,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "deal_2",
      code: "DF-2026-002",
      campaignId: "cmp_2",
      creatorId: "user_creator_1",
      title: "7 Days with Kinetik Low-Profile Keyboard",
      pitchSummary:
        "1x Full YouTube Review + 1x TikTok Sound Test ASMR dengan kode voucher eksklusif.",
      agreedAmount: 18000000,
      status: "ready_for_finance" as const,
      returnReason: null,
      mediaKitSnapshotJson: mediaKitSnapshot,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "deal_3",
      code: "DF-2026-003",
      campaignId: "cmp_1",
      creatorId: "user_creator_1",
      title: "Podcast Studio Morning Ritual",
      pitchSummary:
        "2x Instagram Stories + 1x Short-form Reels bertema morning productivity.",
      agreedAmount: 11500000,
      status: "submitted" as const,
      returnReason: null,
      mediaKitSnapshotJson: mediaKitSnapshot,
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const d of demoDeals) {
    await db.insert(deals).values(d).onConflictDoNothing();
  }

  const demoDeliverables = [
    {
      id: "deliv_1",
      dealId: "deal_1",
      type: "youtube_video" as const,
      title: "YouTube Integration — Deep Work Desk Routine",
      description: "Segmen integrasi 60–90 detik di paruh pertama video + link deskripsi.",
      draftUrl: "https://drive.google.com/file/d/demo-draft-video-01",
      liveUrl: null,
      status: "revision_requested" as const,
      dueDate: "2026-02-20",
      updatedAt: now,
    },
    {
      id: "deliv_2",
      dealId: "deal_1",
      type: "reels" as const,
      title: "Instagram Reels — 30s Aesthetic Pouring Shot",
      description: "Reels vertikal 9:16 menampilkan produk dan promo code.",
      draftUrl: "https://drive.google.com/file/d/demo-draft-reels-02",
      liveUrl: "https://instagram.com/reel/demo-live-02",
      status: "live_verified" as const,
      dueDate: "2026-02-25",
      updatedAt: now,
    },
    {
      id: "deliv_3",
      dealId: "deal_2",
      type: "youtube_video" as const,
      title: "YouTube Full Review — Kinetik Keyboard",
      description: "Full review 10 menit termasuk sound test & battery benchmark.",
      draftUrl: "https://drive.google.com/file/d/demo-draft-kb-03",
      liveUrl: "https://youtube.com/watch?v=demo-kinetik-03",
      status: "live_verified" as const,
      dueDate: "2026-02-15",
      updatedAt: now,
    },
  ];

  for (const del of demoDeliverables) {
    await db.insert(deliverables).values(del).onConflictDoNothing();
  }

  await db
    .insert(revisionNotes)
    .values([
      {
        id: "rev_1",
        deliverableId: "deliv_1",
        authorId: "user_manager_1",
        timestampRef: "01:18",
        comment:
          "Logo kemasan Cold Brew agak gelap di sudut kanan—tolong naikkan exposure sedikit atau tahan shot 2 detik lebih lama.",
        isResolved: false,
        createdAt: now,
      },
      {
        id: "rev_2",
        deliverableId: "deliv_1",
        authorId: "user_manager_1",
        timestampRef: "02:05",
        comment:
          "Tambahkan overlay kode promo KINETIK20 di lower-third saat menyebut diskon.",
        isResolved: true,
        createdAt: now,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(documents)
    .values([
      {
        id: "doc_mou_1",
        dealId: "deal_1",
        docType: "mou" as const,
        docNumber: "MOU/DF/2026/01/0001",
        verifyHash: "df-mou-9f81a2c4",
        metadataJson: JSON.stringify({
          brandName: "KopiKinetik Indonesia",
          creatorName: "Raka Pratama",
          agreedAmount: 24500000,
        }),
        issuedAt: now,
      },
      {
        id: "doc_mou_2",
        dealId: "deal_2",
        docType: "mou" as const,
        docNumber: "MOU/DF/2026/02/0002",
        verifyHash: "df-mou-4e72b9d1",
        metadataJson: JSON.stringify({
          brandName: "Kinetik Gear",
          creatorName: "Raka Pratama",
          agreedAmount: 18000000,
        }),
        issuedAt: now,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(payouts)
    .values({
      id: "pay_2",
      dealId: "deal_2",
      financeId: null,
      grossAmount: 18000000,
      taxAmount: 450000,
      netAmount: 17550000,
      proofUrl: null,
      status: "pending" as const,
      paidAt: null,
      createdAt: now,
    })
    .onConflictDoNothing();

  await db
    .insert(activityLogs)
    .values([
      {
        id: "act_1",
        dealId: "deal_1",
        actorId: "user_creator_1",
        action: "PITCH_SUBMITTED",
        summary: "Raka Pratama mengajukan pitch untuk Launch Cold Brew Focus Series Q1.",
        payloadJson: "{}",
        createdAt: now,
      },
      {
        id: "act_2",
        dealId: "deal_1",
        actorId: "user_brand_1",
        action: "DEAL_LOCKED_MOU_ISSUED",
        summary: "Dimas Wijaya menyetujui & mengunci deal; MoU MOU/DF/2026/01/0001 diterbitkan.",
        payloadJson: "{}",
        createdAt: now,
      },
      {
        id: "act_3",
        dealId: "deal_1",
        actorId: "user_manager_1",
        action: "REVISION_REQUESTED",
        summary: "Nadia Kusuma menambahkan 2 catatan revisi ber-timestamp pada YouTube Integration.",
        payloadJson: "{}",
        createdAt: now,
      },
      {
        id: "act_4",
        dealId: "deal_2",
        actorId: "user_manager_1",
        action: "DEAL_READY_FOR_FINANCE",
        summary: "Semua deliverable diverifikasi tayang. Deal siap diproses Finance.",
        payloadJson: "{}",
        createdAt: now,
      },
    ])
    .onConflictDoNothing();

  console.log("DealForge seed complete!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
