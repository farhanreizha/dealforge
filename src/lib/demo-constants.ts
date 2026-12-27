export const DEMO_VERIFY_HASH = "df-mou-9f81a2c4";
export const DEMO_VERIFY_PATH = `/verify/${DEMO_VERIFY_HASH}`;

export const DEMO_DEAL_SPECIMEN = {
  code: "DF-2026-0001",
  title: "Deep Work Routine + Cold Brew Integration",
  brandName: "KopiKinetik Indonesia",
  creatorName: "Raka Pratama",
  creatorHandle: "@rakatechstudio",
  agreedAmount: 24_500_000,
  taxAmount: 612_500,
  netAmount: 23_887_500,
  mouNumber: "MOU/DF/2026/0001",
  verifyHash: DEMO_VERIFY_HASH,
  subscribers: "184.5K",
  avgViews: "42.8K",
  engagementRate: "6.4%",
} as const;

export const DEMO_PAYOUT_SPECIMEN = {
  code: "DF-2026-0002",
  title: "7 Days with Kinetik Low-Profile Keyboard",
  brandName: "Kinetik Gear",
  grossAmount: 18_000_000,
  taxAmount: 450_000,
  netAmount: 17_550_000,
} as const;
