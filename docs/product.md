# DealForge — Product Overview (`product.md`)

> **Product**: DealForge — Creator & Brand Sponsorship Deal Room  
> **Status**: MVP Feature-Complete (Phases 1–4 Delivered)  
> **Last Updated**: 2026-12-27

---

## 1. Users

DealForge serves a multi-stakeholder Creator Economy workflow structured around **4 core authenticated roles** (strict Separation of Duties) plus **2 external/secondary audiences**.

### Primary Users (4-Role RBAC)

| Role (`schema.ts`) | Persona & Home Route | Goals & Key Capabilities |
| :--- | :--- | :--- |
| **Creator** (`creator`) | Independent content creators / studios (e.g., *Raka Pratama — Raka Tech Studio*) · `/creator` | Maintain a verifiable Media Kit (sync YouTube stats or edit rate cards), discover open brand campaigns, save private `draft` pitches or submit final pitches with an immutable Media Kit snapshot, revise `returned` pitches, submit deliverable draft & live proof URLs, check off timestamped revision notes, and download official MoU/Invoice PDFs. |
| **Campaign Manager** (`campaign_manager`) | Agency or brand content reviewers (e.g., *Nadia Kusuma — NovaPulse Agency*) · `/manager` | Triage incoming creator pitches (`returned` with revision reason or `rejected`), define and edit deliverables on active deals, add **timestamped revision notes** (e.g., `01:18`), approve final drafts, and verify live published URLs so completed deals automatically advance to Finance. |
| **Brand / Agency Admin** (`brand_admin`) | Brand campaign owners & budget holders (e.g., *Dimas Wijaya — KopiKinetik Indonesia*) · `/brand` | Create, edit, close, or reopen sponsorship campaigns, monitor budget utilization, negotiate and **Lock Deals** (`submitted` → `active`, automatically issuing a numbered verifiable MoU and updating committed spend), and export financial reports. |
| **Finance** (`finance`) | Accounts payable & settlement officers (e.g., *Sinta Maharani — KopiKinetik Finance*) · `/finance` | Process only milestone-gated deals (`ready_for_finance`), issue verifiable **Invoice PDFs** with QR codes, calculate Gross / PPh 2.5% / Net payout + Indonesian *Terbilang*, record transfer receipt URLs to settle deals as `paid`, export Excel reports (`.xlsx`), and review pipeline/budget analytics. |

### Secondary Users & Stakeholders

- **External Verifiers / Auditors / Partners (Unauthenticated)** — Access `/verify/[hash]` (via QR scan on PDF MoUs/Invoices or direct link) without logging in to verify document authenticity, document number, involved parties, agreed value (*Terbilang*), and live deal status.
- **Portfolio Reviewers & Technical Evaluators** — Use the **1-Click Demo Role Switcher** (when `NEXT_PUBLIC_DEMO_MODE=true`) on `/login` and the dashboard header to experience the full 4-role workflow without manual account setup.

---

## 2. Purpose

### Problem Statement
Brand–creator sponsorship collaborations are typically fragmented across disconnected tools: DMs/WhatsApp for negotiation, Google Docs for briefs and contracts, Google Drive for video drafts, and manual spreadsheets for invoicing. This fragmentation causes three recurring failures:
1. **Untraceable Content Revisions** — Creators and reviewers lose track of which draft version and which exact video timestamp still need changes.
2. **Manual, Error-Prone Legal & Billing Docs** — Sponsorship MoUs, document numbers, tax deductions (PPh), and spelled-out amounts (*Terbilang*) are compiled manually and difficult for external parties to verify.
3. **Payout Bottlenecks** — Finance teams lack objective proof that every contracted deliverable has actually gone live according to brief, delaying creator payouts.

### Product Mission & Value Proposition
**DealForge** consolidates the entire sponsorship lifecycle into one structured, auditable **Deal Room**:

> **Pitching → Deal Locking & Auto-MoU → Deliverable Revision Loop → Live Proof Verification → Milestone-Gated Payout**

### Core Product Pillars
1. **Credible Pitching via Media Kit Sync & Immutable Snapshots** — Creators sync public channel metrics (YouTube Data API v3 with deterministic local fallback). When a pitch is submitted, DealForge freezes a `mediaKitSnapshotJson` so brand evaluations remain historically accurate.
2. **Interactive Deal Room & Timestamped Revision Loop** — Every deal centralizes brief context, deliverables, timestamped feedback (`MM:SS` / `HH:MM:SS`), mandatory note resolution before resubmission, and an immutable `activity_logs` timeline.
3. **Verifiable Automated Document Engine** — Locking a deal automatically issues a sequential **MoU** (`MOU/DF/YYYY/MM/XXXX`), and Finance issues sequential **Invoices** (`INV/DF/YYYY/MM/XXXX`). Both render as downloadable PDFs embedding a **QR Code** linked to the public `/verify/[hash]` registry, PPh 2.5% calculation, and Indonesian *Terbilang*.
4. **Milestone-Gated Settlement & Visibility** — Deals only enter Finance's queue (`ready_for_finance`) once 100% of deliverables reach `live_verified`, automatically creating a payout record and feeding Excel exports and Recharts analytics.

---

## 3. Constraints

### Architectural & Technology Guardrails
- **Monolith Fullstack Stack**: Built on Next.js `15.5.31` (App Router), React `19.1.0`, TypeScript (`strict: true`), Tailwind CSS v4, Drizzle ORM + local SQLite (`@libsql/client` → `file:./local.db`), Zod v4 (`^4.6.7`), `jose` + `bcryptjs`, `@react-pdf/renderer`, `qrcode`, `exceljs`, and `recharts`.
- **Production Build Configuration**: `npm run build` must remain `next build` (without `--turbopack`), and `next.config.ts` must preserve `serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"]` because Next.js 15.5 with `--turbopack` fails to parse `@libsql/hrana-client`'s `LICENSE` file.
- **Test Runner Compatibility**: `vitest` must remain on `^3.x` while `@types/node` is `^20` (Vitest v5 requires `@types/node >=22`).
- **Icon Library Limitation**: Installed `lucide-react` (`^1.96.0`) omits brand icons (`Youtube`, `Instagram`, `Tiktok`); UI uses generic icons (`PlayCircle`, `Video`, etc.).

### Security, RBAC & Data Privacy Constraints
- **Defense-in-Depth Auth**: Edge Middleware (`src/middleware.ts`) guards dashboard/deal routes, and every API handler and Server Component re-verifies session & role via `getSessionUser()` / `requireSessionUser()`. Client-supplied actor IDs or roles are never trusted.
- **Strict State Machine Enforcement**: Deal and deliverable status changes cannot bypass `canTransitionDeal()` / `canTransitionDeliverable()` in `src/modules/deals/state-machine.ts`.
- **Draft Privacy & Creator Ownership**: Enforced via `src/modules/deals/visibility.ts` — `draft` deals are visible only to their owning creator, and creators can only view/access their own deals across all statuses (unauthorized access returns `404`).
- **Atomic Multi-Table Writes & Audit Trail**: Cross-table operations (locking a deal + issuing MoU + updating campaign spend; verifying final deliverable + queueing payout; confirming payment) run inside Drizzle transactions and append immutable `activity_logs`.
- **Input & URL Safety**: All mutations validate payloads with Zod v4; external URLs (`draftUrl`, `liveUrl`, `proofUrl`) allow only `http://` and `https://` protocols. Public `/verify/[hash]` never exposes sensitive fields such as `passwordHash` or private credentials.

### Domain & Operational Scope Constraints
- **Currency & Tax Domain Rules**: Monetary amounts are stored as **integers** in IDR (`formatIDR`) with default PPh withholding tax of `2.5%` (`calculatePayout`) and Indonesian spelled-out currency (`terbilangIDR`) preserved for MoU/Invoice outputs.
- **Offline / Local Demo Resilience**: Runs locally on SQLite (`DATABASE_URL="file:./local.db"`) with an idempotent seeder and a deterministic YouTube sync fallback when `YOUTUBE_API_KEY` is empty.
- **MVP Storage Scope**: Direct binary file uploads (UploadThing / Cloudflare R2 / S3) are deferred beyond MVP; drafts, live proofs, and transfer receipts are currently submitted as validated URLs.

---

## 4. Evidence on Hand

All claims above are grounded directly in repository artifacts, code, seed data, git history, and automated test runs observed in this workspace.

### A. Planning, Architecture & Governance Artifacts
- **Concept Exploration**: [`docs/ide_eksplorasi_produk_baru.md`](./ide_eksplorasi_produk_baru.md) — Documents the 5 core architectural patterns adapted into DealForge and compares 5 candidate product concepts.
- **MVP Blueprint**: [`docs/blueprint_mvp_dealforge.md`](./blueprint_mvp_dealforge.md) — Defines the 4-role RBAC matrix, Mermaid state machine, 9-table ERD, portfolio "wow-factors", and 4-phase roadmap.
- **Phase Walkthrough & Progress Tracker**: [`docs/walkthrough_fase_1.md`](./walkthrough_fase_1.md) and [`docs/PROGRESS.md`](./PROGRESS.md) — Track delivery across Phases 1–4 plus post-MVP security fixes.
- **Engineering & Git Rules**: [`AGENTS.md`](../AGENTS.md) and `.agents/rules/01–05` — Codify architecture boundaries, RBAC/DB rules, anti-hallucination verification gates, and Conventional Commits + feature branching.

### B. Implemented Codebase & Seeded Demo Data
- **Database Schema & Idempotent Seed**:
  - 9 tables implemented in [`src/server/db/schema.ts`](../src/server/db/schema.ts): `users`, `creator_profiles`, `campaigns`, `deals`, `deliverables`, `revision_notes`, `documents`, `payouts`, `activity_logs`.
  - Seeded via [`src/server/db/seed.ts`](../src/server/db/seed.ts): 4 demo role accounts (`creator@dealforge.dev`, `manager@dealforge.dev`, `brand@dealforge.dev`, `finance@dealforge.dev`), 1 Media Kit (`@rakatechstudio`), 2 open campaigns (`KopiKinetik Indonesia`, `Kinetik Gear`), 3 deals (`active`, `ready_for_finance`, `submitted`), 3 deliverables, 2 timestamped revision notes, 2 verifiable MoUs (`df-mou-9f81a2c4`, `df-mou-4e72b9d1`), 1 queued payout, and 4 activity logs.
- **Delivered Routes & Capabilities**:
  - 30 compiled Next.js App Router routes recorded in Phase 4 build (`docs/PROGRESS.md`), spanning Landing, Login + Demo Switcher, 4 Role Dashboards, Unified Deal Room, Public QR Verification, and full API coverage (Auth, Campaign CRUD, Media Kit + YouTube Sync, Pitching & Review, Deliverables & Revision Notes, PDF MoU/Invoice download, Finance Invoice/Payout, and Excel Export).
  - Merged milestones on `main`: PR #1 (`feat/dealforge-mvp`) and PR #2 (`fix/creator-deal-ownership`).

### C. Automated Test & Verification Evidence
- **Unit Test Suite (`npm test` — executed 2026-12-27, exit code `0`)**: **5/5 test files, 31/31 tests passed**:
  - [`tests/unit/state-machine.test.ts`](../tests/unit/state-machine.test.ts) — 6 tests (deal/deliverable RBAC transitions, PPh 2.5% payout math, `terbilangIDR`).
  - [`tests/unit/phase2-domain.test.ts`](../tests/unit/phase2-domain.test.ts) — 11 tests (discriminated draft/submit pitch schemas, review schema, campaign date/budget validation, sequential MoU/Invoice numbering & verify hashes, deterministic YouTube mock fallback).
  - [`tests/unit/phase3-deliverables.test.ts`](../tests/unit/phase3-deliverables.test.ts) — 6 tests (safe HTTP/HTTPS URL validation, `MM:SS`/`HH:MM:SS` timestamps, deliverable/revision schemas, auto-advance to `ready_for_finance`).
  - [`tests/unit/phase4-finance.test.ts`](../tests/unit/phase4-finance.test.ts) — 4 tests (payout receipt URL validation, funnel/budget analytics aggregation, live binary `%PDF-` + embedded QR code generation via `@react-pdf/renderer` and `qrcode`).
  - [`tests/unit/deal-visibility.test.ts`](../tests/unit/deal-visibility.test.ts) — 4 tests (draft pitch privacy and strict creator deal ownership).

### D. Known Evidence Gaps (Out of Scope / Next Validation Steps)
- **Browser E2E Testing**: Playwright 4-role end-to-end tests are listed as an optional follow-up in [`docs/PROGRESS.md`](./PROGRESS.md) and have not yet been implemented or executed.
- **Live User & Production Validation**: Current evidence is engineering, functional, and demo-data validation; no real external creator/brand user interviews, production usage analytics, live YouTube API quota testing, or third-party object storage / payment gateway integrations have been run yet.
