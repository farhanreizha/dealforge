import type { UserRole } from "@/server/db/schema";

export const DEMO_VERIFY_HASH = "df-mou-9f81a2c4";
export const DEMO_VERIFY_PATH = `/verify/${DEMO_VERIFY_HASH}`;

export const DEMO_DEFAULT_CREDENTIALS = {
  email: "creator@dealforge.dev",
  password: "dealforge123",
} as const;

export interface DemoRoleAccount {
  role: UserRole;
  title: string;
  shortLabel: string;
  name: string;
  org: string;
  email: string;
  stage: string;
  summary: string;
}

export const DEMO_ROLE_ACCOUNTS: readonly DemoRoleAccount[] = [
  {
    role: "creator",
    title: "Creator",
    shortLabel: "Creator",
    name: "Raka Pratama",
    org: "Raka Tech Studio",
    email: "creator@dealforge.dev",
    stage: "Pitch & Drafts",
    summary:
      "Sync Media Kit, submit pitches, resolve timestamped revisions, and send live links.",
  },
  {
    role: "brand_admin",
    title: "Brand Admin",
    shortLabel: "Brand Admin",
    name: "Dimas Wijaya",
    org: "KopiKinetik Indonesia",
    email: "brand@dealforge.dev",
    stage: "Deal Lock & MoU",
    summary:
      "Manage campaign budgets, approve final terms, and lock deals to issue verifiable MoU PDFs.",
  },
  {
    role: "campaign_manager",
    title: "Campaign Manager",
    shortLabel: "Manager",
    name: "Nadia Kusuma",
    org: "NovaPulse Agency",
    email: "manager@dealforge.dev",
    stage: "Review & Verify",
    summary:
      "Define deliverables, pin timestamped draft notes, and verify live publication.",
  },
  {
    role: "finance",
    title: "Finance",
    shortLabel: "Finance",
    name: "Sinta Maharani",
    org: "KopiKinetik Finance",
    email: "finance@dealforge.dev",
    stage: "Invoice & Payout",
    summary:
      "Issue QR-verifiable invoices with PPh 2.5%, confirm IDR payouts, and export Excel.",
  },
] as const;

export const DEMO_DEAL_SPECIMEN = {
  code: "DF-2026-001",
  title: "Deep Work Routine + Cold Brew Integration",
  brandName: "KopiKinetik Indonesia",
  creatorName: "Raka Pratama",
  creatorHandle: "@rakatechstudio",
  agreedAmount: 24_500_000,
  taxAmount: 612_500,
  netAmount: 23_887_500,
  mouNumber: "MOU/DF/2026/01/0001",
  verifyHash: DEMO_VERIFY_HASH,
  subscribers: "184.5K",
  avgViews: "42.8K",
  engagementRate: "6.4%",
} as const;

export const DEMO_PAYOUT_SPECIMEN = {
  code: "DF-2026-002",
  title: "7 Days with Kinetik Low-Profile Keyboard",
  brandName: "Kinetik Gear",
  grossAmount: 18_000_000,
  taxAmount: 450_000,
  netAmount: 17_550_000,
} as const;
