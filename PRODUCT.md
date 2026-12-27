# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

### Operational Roles (4-Role RBAC)
- **Creator:** Independent content creator who maintains a verified Media Kit, discovers open brand campaigns, submits sponsorship pitches (`draft` or `submitted`), responds to negotiation feedback, uploads content drafts, resolves timestamped revision notes, submits live proof URLs, and downloads MoU/Invoice PDFs.
- **Campaign Manager (Reviewer):** Reviews creator pitches (`Return` or `Reject`), defines deal deliverables, leaves timestamped revision notes on draft content, approves drafts, and verifies live proof URLs.
- **Brand / Agency Admin:** Creates, edits, and closes sponsorship campaigns (budget, period, deliverable requirements), locks final deals (`Active`, triggering automatic MoU generation), and oversees campaign execution.
- **Finance:** Reviews milestone-verified deals (`Ready for Finance`), issues verifiable Invoice PDFs (with IDR `Terbilang` and 2.5% PPh withholding calculation), records transfer proof to mark deals `Paid`, and exports financial reports to Excel.

### Evaluation & Growth Audience
- **Dual-purpose audience:** Evaluated today as a live portfolio showcase by recruiters, engineers, and prospective clients via the 1-Click Demo Role Switcher, while architected to transition into a real multi-tenant product for creators, agencies, and brands.

## Product Purpose

DealForge replaces fragmented sponsorship collaboration (DMs/WhatsApp for negotiation, scattered docs for briefs and contracts, cloud folders for video drafts, and spreadsheets for invoicing) with a single structured Deal Room covering the full lifecycle from pitching to payout.

Success means every deal moves through an auditable workflow with clear role accountability, traceable content revisions, verifiable legal/financial documents, and payouts gated strictly on live content verification—while remaining immediately testable end-to-end by any evaluator in one click.

## Positioning

Four structural mechanisms differentiate DealForge from generic project trackers or creator directories:
1. **Immutable Media Kit Snapshot:** Syncs creator stats (YouTube Data API v3 with manual/mock fallback) and captures a frozen snapshot at pitch submission so evaluation metrics remain historically accurate.
2. **Timestamped Deliverable Revision Thread:** Ties reviewer feedback to exact video timestamps with per-item creator resolution checklists before resubmission.
3. **Verifiable MoU & Invoice PDF Engine with Public QR (`/verify/[hash]`):** Auto-generates numbered MoU and Invoice PDFs with Indonesian Rupiah formatting (`formatIDR`), spelled-out `Terbilang` (`terbilangIDR`), 2.5% PPh calculation, and a public no-login QR verification page.
4. **Milestone-Gated Payouts:** Automatically transitions a deal to `ready_for_finance` and creates its payout record only after every deliverable reaches `live_verified`.

## Operating Context

- **Environment:** Web application (Next.js App Router) spanning public landing (`/`) and QR verification (`/verify/[hash]`), authentication (`/login`), 4 role dashboards (`/creator`, `/manager`, `/brand`, `/finance`), and the Unified Deal Room (`/deals/[id]`).
- **Demo Mode Ritual:** When `NEXT_PUBLIC_DEMO_MODE=true`, evaluators switch across all 4 seeded role accounts in one click from login or the dashboard shell to test the complete end-to-end workflow without manual registration.
- **Regional Currency & Document Conventions:** All UI copy is in English, while all monetary values remain in Indonesian Rupiah (`IDR`). MoU and Invoice PDF documents retain `formatIDR`, spelled-out `Terbilang` (`terbilangIDR`), and 2.5% PPh withholding tax.

## Capabilities and Constraints

### Confirmed Capabilities (MVP Phases 1–4 Complete)
- 4-role RBAC (`creator`, `campaign_manager`, `brand_admin`, `finance`) via JWT cookie session (`jose` + `bcryptjs`) and Edge middleware.
- Enforced deal and deliverable state machine (`draft` -> `submitted` -> `returned` / `rejected` / `active` -> `ready_for_finance` -> `paid`; deliverables `pending` -> `in_review` -> `revision_requested` -> `approved` -> `live_verified`) with persistent activity audit logs.
- Strict privacy rules: `draft` pitches are visible only to their owning creator; creators can only access deals they own across all statuses.
- Campaign CRUD, Media Kit editor + YouTube Data API v3 sync (mock fallback), discriminated Draft/Submit pitch validation, Pitch Review & Auto-MoU issuance, Deliverable CRUD + Timestamped Revision Notes + Live Proof verification, PDF MoU/Invoice + QR download, Finance Invoice/Mark Paid + Excel export + Recharts analytics.

### Language & Domain Constraints
- **Canonical UI Language:** 100% English across all web UI surfaces, navigation, labels, status messages, error messages, documentation, and new artifacts. Any remaining Indonesian UI strings on existing pages must be converted to English.
- **Currency & Document Exception:** Currency remains in Indonesian Rupiah (`IDR` via `formatIDR`) throughout the app. Indonesian spelled-out currency (`terbilangIDR`) and 2.5% PPh tax calculations remain scoped to MoU/Invoice PDF generation (per `AGENTS.md`).

### Technical Guardrails
- Production builds must use `next build` (without `--turbopack`) and retain `serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"]` in `next.config.ts`.
- All state-changing operations must pass through `requireSessionUser()` / `getSessionUser()` and `src/modules/deals/state-machine.ts`.

### Undecided / Future Decisions
- Multi-tenant organization onboarding, self-serve user registration, and production cloud database/file storage migration (beyond local SQLite) are not yet finalized.
- End-to-end 4-role Playwright test suite is pending/optional.

## Brand Commitments

- **Product Name:** DealForge
- **Monogram:** `DF`
- **Voice:** Clear, consistent English-only product copy across all UI surfaces (keeping monetary values in IDR, with Indonesian `Terbilang` scoped to MoU/Invoice PDFs).

## Evidence on Hand

- **Seeded demo dataset (`src/server/db/seed.ts`):** 4 demo accounts (`creator@dealforge.dev`, `manager@dealforge.dev`, `brand@dealforge.dev`, `finance@dealforge.dev`), 1 creator profile, 2 open campaigns, 3 deals (`active`, `ready_for_finance`, `submitted`), 3 deliverables, 2 timestamped revision notes, 2 verifiable MoU documents (`df-mou-9f81a2c4`, `df-mou-4e72b9d1`), 1 payout record, and 4 activity logs.
- **Reference documentation:** `docs/blueprint_mvp_dealforge.md`, `docs/PROGRESS.md`, `AGENTS.md`.
- **Absences (do not fabricate):** No real customer testimonials, brand/client logos, live production metrics, pricing tiers, or press quotes exist. Never fabricate social proof or benchmarks; keep sample records clearly framed as seeded demo data.

## Product Principles

1. **Single-Room Continuity:** Keep negotiation, deliverables, timestamped feedback, contracts, payout status, and audit logs together in one Deal Room rather than fragmenting context across external tools.
2. **Enforced Workflow Integrity:** Gate deal locks, document issuance, and payouts behind explicit role permissions and state transitions so legal and financial records always match verified work.
3. **Verifiable by Default:** Make critical records—media kit snapshots, MoUs, and invoices—tamper-evident and independently inspectable via public QR verification.
4. **Zero-Friction Evaluation:** Preserve 1-click 4-role demo exploration without compromising real RBAC or deal privacy boundaries.
5. **Honest Data, Consistent English UI:** Use 100% English copy across every UI surface while keeping currency in IDR (and `Terbilang`/PPh accuracy in MoU/Invoice PDFs), and never invent real-world testimonials or metrics.

## Accessibility & Inclusion

- **Baseline Standard:** WCAG 2.1 Level AA across all web surfaces (keyboard operability, visible focus indicators, semantic structure/labels, and accessible contrast).
