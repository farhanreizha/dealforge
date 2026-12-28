# DealForge — Project Progress & Agent Handoff Tracker

> **Last Updated**: 2026-12-28  
> **Project Root**: `F:\project\dealforge`  
> **Current Phase**: **Phase 4 Completed (MVP Feature-Complete)** — Optional: Playwright E2E Tests

File ini dirancang agar developer maupun AI agent pada sesi/percakapan lain dapat langsung memahami progres terkini, keputusan teknis, serta langkah berikutnya tanpa harus membaca ulang seluruh codebase.

---

## 1. Status Ringkas per Fase

| Fase | Nama Fase | Status | Catatan |
| :--- | :--- | :---: | :--- |
| **Fase 1** | Fondasi, Auth, RBAC & Seed Demo | **DONE** | DB SQLite ter-push & seeded, 6/6 unit test lulus, `npm run build` lulus (14 route). |
| **Fase 2** | Campaign CRUD, Media Kit Sync & Pitching Flow | **DONE** | Campaign CRUD, Media Kit + YouTube Sync (mock fallback), Pitching (Zod discriminated), Pitch Review & Auto-MoU, 17/17 unit tests & build passed (20 routes). |
| **Fase 3** | Unified Deal Room Interaktif & Deliverable Revision Loop | **DONE** | Deliverable CRUD, Draft/Live URL submit, Timestamped Revision Notes + Resolve loop, Live Verify auto-transition to `ready_for_finance` + payout queue; 23/23 unit tests & build passed (26 routes). |
| **Fase 4** | Document Engine (PDF MoU/Invoice + QR), Finance & Polish | **DONE** | PDF MoU/Invoice + QR (`@react-pdf/renderer`, `qrcode`), Finance Issue Invoice & Mark Paid, Excel Export (`exceljs`), Recharts Analytics; 27/27 unit tests & build passed (30 routes). |

---

## 2. Detail Pekerjaan Selesai (Fase 1)

### Infrastruktur & Konfigurasi
- [x] Next.js 15.5.31 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- [x] Drizzle ORM + `@libsql/client` (SQLite lokal `file:./local.db`) — [drizzle.config.ts](../drizzle.config.ts), [src/server/db/index.ts](../src/server/db/index.ts)
- [x] Vitest v3 unit test setup — [vitest.config.ts](../vitest.config.ts)
- [x] Environment config — `.env` & `.env.example` (`DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DEMO_MODE`, `YOUTUBE_API_KEY`)
- [x] Dokumentasi arsitektur & blueprint di `docs/`

### Database Schema & Seed
- [x] 9 Tabel SQLite di [src/server/db/schema.ts](../src/server/db/schema.ts):
  `users`, `creator_profiles`, `campaigns`, `deals`, `deliverables`, `revision_notes`, `documents`, `payouts`, `activity_logs`
- [x] Seeder idempoten di [src/server/db/seed.ts](../src/server/db/seed.ts):
  - 4 akun demo (password: `dealforge123`):
    - `creator@dealforge.dev` (`creator`)
    - `manager@dealforge.dev` (`campaign_manager`)
    - `brand@dealforge.dev` (`brand_admin`)
    - `finance@dealforge.dev` (`finance`)
  - 1 creator profile, 2 open campaigns, 3 deals (`deal_1` active, `deal_2` ready_for_finance, `deal_3` submitted), 3 deliverables, 2 timestamped revision notes, 2 verifiable MoU documents (`df-mou-9f81a2c4`, `df-mou-4e72b9d1`), 1 payout record, 4 activity logs.

### Domain Logic, Auth & RBAC
- [x] Workflow State Machine & Payout Calculator (Gross, PPh 2.5%, Net) — [src/modules/deals/state-machine.ts](../src/modules/deals/state-machine.ts)
- [x] Formatter `formatIDR`, `formatCompactNumber`, `terbilangIDR` — [src/lib/format.ts](../src/lib/format.ts)
- [x] JWT Cookie Session (`jose`) + `bcryptjs` + RBAC helpers — [src/server/auth/session.ts](../src/server/auth/session.ts)
- [x] Edge RBAC Middleware — [src/middleware.ts](../src/middleware.ts)
- [x] Auth API Routes: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/demo-switch`

### UI & Routes (Read & Demo Navigation)
- [x] Landing page (`/`) & Login + 1-Click Demo Role Switcher (`/login`)
- [x] Shared shell & badges — [src/components/dashboard-shell.tsx](../src/components/dashboard-shell.tsx), [src/components/demo-role-switcher.tsx](../src/components/demo-role-switcher.tsx), [src/components/status-badge.tsx](../src/components/status-badge.tsx)
- [x] 4 Role Dashboards: `/creator`, `/manager`, `/brand`, `/finance`
- [x] Unified Deal Room (`/deals/[id]`) — read view lengkap dengan deliverables, revision notes, media kit snapshot, documents, payout, & activity timeline
- [x] Public QR Document Verification (`/verify/[hash]`) — tanpa login

---

## 3. Catatan Teknis Penting untuk Agent Berikutnya

1. **Production Build (`next build`)**:
   - Script `build` sengaja menggunakan `next build` (tanpa `--turbopack`) dan `serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"]` di [next.config.ts](../next.config.ts) karena `next build --turbopack` di Next 15.5 gagal mem-parse file `LICENSE` pada `@libsql/hrana-client`.
2. **Vitest & `@types/node`**:
   - Gunakan `vitest@3` selama `@types/node` berada di `^20` (Vitest v5 meminta `@types/node >=22`).
3. **Lucide Icons**:
   - Versi `lucide-react` yang terpasang tidak menyertakan brand icons seperti `Youtube`; gunakan ikon generik (`PlayCircle`, `Video`, dll).
4. **Perintah Verifikasi Wajib Setelah Perubahan**:
   ```powershell
   npm run db:push
   npm run db:seed
   npm test
   npm run build
   ```
5. **Draft Pitch Privacy (2026-12-27 fix)**:
   - Deals with status `draft` are visible ONLY to the creator who saved them. Enforced via `canViewDeal` / `filterVisibleDeals` in [src/modules/deals/visibility.ts](../src/modules/deals/visibility.ts).
   - `getAllDealsWithContext(viewer)` now requires the session user and filters drafts; the Deal Room (`/deals/[id]`), document PDF route, deal review route, and add-deliverable route return 404 for drafts not owned by the viewer. Covered by [deal-visibility.test.ts](../tests/unit/deal-visibility.test.ts).
6. **Creator Deal Ownership (2026-12-27 fix)**:
   - `canViewDeal` also restricts the `creator` role to deals they own in **any** status, so a creator can no longer open another creator's Deal Room via direct URL (404). `returned` deals remain visible to internal roles by design.
7. **Landing Page Audit Overhaul & Design Tokens (2026-12-27)**:
   - Added `PRODUCT.md` and `.impeccable/config.json` (`buildPath: "comp"`) establishing 100% English UI copy with IDR currency.
   - Fixed `src/app/globals.css` (`var(--font-sans)` replaces the `Arial` override so `Geist` renders) and introduced semantic color tokens (`--surface`, `--ink`, `--accent`, `--verified`, etc.) with WCAG 2.1 AA contrast (`#4f46e5` primary accent) and `focus-visible` outlines.
   - Rebuilt `/` ([src/app/page.tsx](../src/app/page.tsx)) as a static route (`○ /`, 177 B) featuring real seeded Deal Room proof (`DF-2026-0001`), the 4-role workflow ledger, milestone-gated IDR payout math, ≥44px touch targets, semantic landmarks, and centralized demo hash ([src/lib/demo-constants.ts](../src/lib/demo-constants.ts)); normalized `Keluar` -> `Sign Out` in `dashboard-shell.tsx` and removed unused `public/*.svg` boilerplate.
8. **Public Verification Page Overhaul (`/verify/[hash]`, 2026-12-27)**:
   - Rebuilt [src/app/verify/[hash]/page.tsx](../src/app/verify/%5Bhash%5D/page.tsx) using DealForge's warm-paper semantic tokens (`--surface`, `--verified` 5.48:1 AA contrast, `font-display`, `font-mono tabular-nums`), 100% English UI copy (retaining IDR & `<span lang="id">` `Terbilang`), semantic landmarks, 44px touch targets, dynamic `generateMetadata` with `robots: noindex`, and mobile-safe grouped `<dl>` sections.
   - Added full Invoice financial parity (Gross, 2.5% PPh, Net Payout, Net `Terbilang`, Paid Date/Status without exposing `proofUrl`), amber warning seal for `rejected` deals, copy-hash / copy-doc-number / print-receipt actions ([verify-document-actions.tsx](../src/components/verify-document-actions.tsx)), and a branded [not-found.tsx](../src/app/verify/%5Bhash%5D/not-found.tsx).
   - Scoped `getDocumentByVerifyHash` in [dashboard-data.ts](../src/server/services/dashboard-data.ts) so public lookups no longer over-fetch `revisionNotes` or full `users` rows; added pure helpers ([verification.ts](../src/modules/documents/verification.ts)) and 7 unit tests ([document-verification.test.ts](../tests/unit/document-verification.test.ts), 38/38 unit tests passing).
9. **Sign-In & 1-Click Demo Switcher Overhaul (`/login`, 2026-12-27)**:
   - Converted [src/app/login/page.tsx](../src/app/login/page.tsx) into a Server Component exporting `metadata` (`Sign In — DealForge`), checking `getSessionUser()` (auto-redirecting when `NEXT_PUBLIC_DEMO_MODE !== "true"`, or rendering an active-session banner in demo mode), and gating the 4-Role Demo Launchpad behind `NEXT_PUBLIC_DEMO_MODE === "true"`.
   - Built [login-workspace.tsx](../src/components/login-workspace.tsx) pairing a `bg-band-ink` sequential 4-stage Demo Launchpad (first on mobile) with a warm-paper credential form (`autoComplete`, `minLength={6}`, 44px password toggle, `aria-invalid`/`aria-describedby`, per-action `pendingAction` loading at full contrast, safe `catch` blocks, empty default inputs + 1-click "Fill demo credentials" helper, and `--danger*` tokens in [globals.css](../src/app/globals.css)).
   - Normalized [login/route.ts](../src/app/api/auth/login/route.ts) and [demo-switch/route.ts](../src/app/api/auth/demo-switch/route.ts) error responses to 100% English (unifying 401 to `"Invalid email or password."`), added `?next=` deep-link preservation in [middleware.ts](../src/middleware.ts) with safe redirect validation ([redirect.ts](../src/modules/auth/redirect.ts)), unified canonical `DEMO_ROLE_ACCOUNTS` in [demo-constants.ts](../src/lib/demo-constants.ts) across `/login`, `LandingRoleLaunchpad`, and `DemoRoleSwitcher`, and added unit tests ([auth-redirect.test.ts](../tests/unit/auth-redirect.test.ts), 41/41 tests passing).
10. **Creator Workspace & Shared Dashboard Shell Overhaul (`/creator`, 2026-12-27)**:
   - Migrated [dashboard-shell.tsx](../src/components/dashboard-shell.tsx), [demo-role-switcher.tsx](../src/components/demo-role-switcher.tsx), [status-badge.tsx](../src/components/status-badge.tsx), and `/creator` onto DealForge's warm-paper/ink editorial tokens (`--surface`, `--band-ink`, `--accent`, `font-display`, `font-mono tabular-nums`), separating `DemoRoleSwitcher` into a slim dark-ink top bar (with mobile `<select>`, `aria-pressed`, and error feedback) and adding a skip-to-content link, `<nav aria-label>`, `aria-current="page"`, dynamic `activeDealHref`, and `Sign Out` pending/error handling.
   - Inverted `/creator` ([creator/page.tsx](../src/app/(dashboard)/creator/page.tsx)) to a deal-first Operate hierarchy via [creator-deals-list.tsx](../src/components/creator-deals-list.tsx) (urgency sorting for `revision_requested`/`returned` deals, status filter pills, inline deliverable/MoU/payout signals, and actionable empty states).
   - Hardened [creator-media-kit-panel.tsx](../src/components/creator-media-kit-panel.tsx) (high-contrast `bg-band-ink` ledger card, preserved all `rateCardJson` keys including `tiktok`/`story`, 3 chunked `<fieldset>` groups, `htmlFor`/`id`, field-level `data.details` errors, inline YouTube sync, plain-English fallback copy, and formatted sync timestamps) and [creator-explore-campaigns.tsx](../src/components/creator-explore-campaigns.tsx) (WCAG AA `<form>` dialog with `Escape`/backdrop dismiss, dirty-state guard, focus trap/restore, campaign brief/budget reference strip, creator rate-card quick-fill chips, live IDR preview & 20-char counter, and `Open only` filter).
   - Added pure workspace helpers ([workspace.ts](../src/modules/creator/workspace.ts)) and 5 unit tests ([creator-workspace.test.ts](../tests/unit/creator-workspace.test.ts), 46/46 unit tests & `next build` passing).
11. **Deep Deal Lifecycle Module & Domain Glossary (2026-12-27)**:
   - Created [GLOSSARY.md](../GLOSSARY.md) establishing canonical domain terms (`Deal`, `Pitch`, `Media Kit Snapshot`, `Deal Lock`, `MoU`, `Draft Privacy`, `Soft Budget Overrun`).
   - Exported `DealForgeDb` in [src/server/db/index.ts](../src/server/db/index.ts) and implemented the deep Deal write-lifecycle module in [src/modules/deals/deal-module.ts](../src/modules/deals/deal-module.ts) and [src/modules/deals/index.ts](../src/modules/deals/index.ts) (`createDealModule({ db, now? })` + default `dealModule`) returning typed `DealResult<T>` unions across `createPitch`, `revisePitch`, and `reviewDeal`.
   - Reduced [deals/route.ts](../src/app/api/deals/route.ts), [deals/[id]/route.ts](../src/app/api/deals/%5Bid%5D/route.ts), and [deals/[id]/review/route.ts](../src/app/api/deals/%5Bid%5D/review/route.ts) to thin HTTP adapters backed by [src/app/api/deals/_http.ts](../src/app/api/deals/_http.ts).
   - Added a reusable `:memory:` libSQL/Drizzle test harness ([test-db.ts](../tests/helpers/test-db.ts)) and end-to-end Deal lifecycle tests ([deal-module.test.ts](../tests/unit/deal-module.test.ts), 50/50 unit tests & `next build` passing).
12. **Deep Deliverable Revision Loop Module & Shared HTTP Result Adapter (2026-12-27)**:
   - Updated [GLOSSARY.md](../GLOSSARY.md) with Deliverable domain terms and invariants (`Deliverable`, `Revision Note`, `Payout`, `Active-Deal Deliverable Lock`, `Unresolved Note Gate`, `Live Verification Cascade`).
   - Added shared HTTP adapter helper [src/server/http/module-result.ts](../src/server/http/module-result.ts) (`moduleResultToResponse`) reused by both Deal and Deliverable routes.
   - Implemented the deep Deliverable module in [src/modules/deliverables/deliverable-module.ts](../src/modules/deliverables/deliverable-module.ts) and [src/modules/deliverables/index.ts](../src/modules/deliverables/index.ts) (`createDeliverableModule({ db, now? })` + default `deliverableModule`) with 6 entry points (`createDeliverable`, `updateDeliverable`, `submitDeliverableUrl`, `reviewDeliverable`, `addRevisionNote`, `toggleRevisionNote`), closing the missing `deal.status === "active"` guard on revision-note toggles.
   - Reduced all 6 Deliverable and Revision Note route handlers (867 lines) to ~15-line HTTP adapters, extended [test-db.ts](../tests/helpers/test-db.ts) with `deliverables`/`revision_notes`/`payouts`, and added end-to-end SQLite tests ([deliverable-module.test.ts](../tests/unit/deliverable-module.test.ts), 54/54 unit tests & `next build` passing).
13. **Deep Finance Settlement & Ledger Export Module (2026-12-27)**:
   - Updated [GLOSSARY.md](../GLOSSARY.md) with `Invoice`, `Payout Settlement`, `Financial Ledger Export`, and `Idempotent Invoice Issuance`.
   - Implemented the deep Finance module in [src/modules/finance/finance-module.ts](../src/modules/finance/finance-module.ts) and [src/modules/finance/index.ts](../src/modules/finance/index.ts) (`createFinanceModule({ db, now? })` + default `financeModule`) with 3 entry points (`issueInvoice`, `confirmPayout`, `exportFinancialReport`), unifying duplicated invoice/payout upsert logic into a single internal `ensureInvoiceDocument` path, enforcing true idempotency on `issueInvoice`, and reusing `buildCampaignBudgetData` for ExcelJS ledger exports.
   - Reduced [issue-invoice/route.ts](../src/app/api/payouts/%5BdealId%5D/issue-invoice/route.ts), [pay/route.ts](../src/app/api/payouts/%5BdealId%5D/pay/route.ts), and [finance/export/route.ts](../src/app/api/finance/export/route.ts) to thin HTTP adapters, and added end-to-end `:memory:` SQLite + ExcelJS workbook tests ([finance-module.test.ts](../tests/unit/finance-module.test.ts), 58/58 unit tests & `next build` passing).
14. **Deep Verifiable Document Module (2026-12-28)**:
   - Updated [GLOSSARY.md](../GLOSSARY.md) with `Verifiable Document` and `Public Verification Registry`.
   - Implemented the deep Document module in [src/modules/documents/document-module.ts](../src/modules/documents/document-module.ts) and [src/modules/documents/index.ts](../src/modules/documents/index.ts) (`createDocumentModule({ db, now? })`, `documentModule`, and transactional `issueDocumentInTx`), unifying MoU/Invoice issuance, privacy-scoped Public Verification Registry lookups (`verifyByHash`), and viewer-authorized scoped PDF/QR rendering (`renderPdf`).
   - Rewired [deal-module.ts](../src/modules/deals/deal-module.ts) and [finance-module.ts](../src/modules/finance/finance-module.ts) onto `issueDocumentInTx`, reduced [documents/[id]/pdf/route.ts](../src/app/api/documents/%5Bid%5D/pdf/route.ts) to a thin HTTP adapter (eliminating full-table scans via `getDealRoomById`), moved `/verify/[hash]` ([page.tsx](../src/app/verify/%5Bhash%5D/page.tsx)) onto `documentModule.verifyByHash`, removed unused `getDocumentByVerifyHash` from [dashboard-data.ts](../src/server/services/dashboard-data.ts), and added `:memory:` SQLite + PDF/QR tests ([document-module.test.ts](../tests/unit/document-module.test.ts), 61/61 unit tests & `next build` passing).
15. **Deep Workspace Read Module (2026-12-28)**:
   - Added [src/modules/workspace/workspace-queries.ts](../src/modules/workspace/workspace-queries.ts) and [index.ts](../src/modules/workspace/index.ts) (`createWorkspaceQueries({ db })` + default `workspaceQueries`) with `listVisibleDeals(viewer)`, `getDealRoom(viewer, dealId)`, `listCampaigns()`, and `getCreatorMediaKit(viewer)`. Every deal read requires a viewer, so Draft Privacy and Creator ownership are enforced inside the module (`getDealRoom` returns `null` for missing and hidden deals alike).
   - Reads are scoped in SQL (`WHERE`/`inArray`) instead of six full-table scans, creator rows are projected to `id`/`name`/`organization` (no email or `passwordHash`), and the Media Kit Snapshot is parsed once into `mediaKitSnapshot`.
   - Moved `/creator`, `/brand`, `/manager`, `/finance`, and `/deals/[id]` onto it (dropping the redundant creator re-filter and the inline `canViewDeal` + `JSON.parse` in the Deal Room page) and deleted `src/server/services/dashboard-data.ts`. Added `:memory:` SQLite tests ([workspace-queries.test.ts](../tests/unit/workspace-queries.test.ts), 68/68 unit tests & `next build` passing).
16. **Deep Media Kit Module & YouTube Stats Seam (2026-12-28)**:
   - Added [src/modules/media-kit/media-kit-module.ts](../src/modules/media-kit/media-kit-module.ts) and [index.ts](../src/modules/media-kit/index.ts) (`createMediaKitModule({ db, youtubeStats })` + default `mediaKitModule`) with `getMediaKit`, `saveMediaKit`, and `syncYouTube`. The profile upsert that was copy-pasted across the two routes now lives once, and the YouTube network call runs outside any transaction.
   - `YouTubeStatsSource` is a real seam with two adapters: the production adapter (live YouTube Data API, deterministic mock fallback without a key) and a stub in tests. `fetchYouTubeChannelStats` in [youtube-sync.ts](../src/server/services/youtube-sync.ts) now accepts optional `{ apiKey, fetchImpl, now }`, so the API response parser and its fallbacks are tested offline.
   - Reduced [media-kit/route.ts](../src/app/api/media-kit/route.ts) and [sync-youtube/route.ts](../src/app/api/media-kit/sync-youtube/route.ts) to thin HTTP adapters. Added [media-kit-module.test.ts](../tests/unit/media-kit-module.test.ts) (76/76 unit tests & `next build` passing).
   - Known quirk, unchanged: `updateMediaKitSchema` uses `.optional().transform(...)`, so a `PUT /api/media-kit` that omits `youtubeHandle` or `youtubeChannelId` resets them to `null` (an empty string clears intentionally). The Media Kit panel always sends both fields, so only direct API callers are affected.
17. **Auth Token Seam & Role Metadata Hardening (2026-12-28)**:
   - Split Edge-safe JWT primitives (`SESSION_COOKIE_NAME`, `SessionUser`, `signSessionToken`, `verifySessionToken`) into [src/server/auth/token.ts](../src/server/auth/token.ts) so [src/middleware.ts](../src/middleware.ts) no longer imports `next/headers`/`next/navigation` via [src/server/auth/session.ts](../src/server/auth/session.ts).
   - Unified canonical `ROLE_HOME_PATH`, `ROLE_LABELS`, `ROLE_ROUTE_MAP`, `isValidUserRole`, and `getAllowedRolesForPath` into client-safe [src/modules/auth/redirect.ts](../src/modules/auth/redirect.ts), removing duplicate `ROLE_HOME_PATHS` and updating [src/app/login/page.tsx](../src/app/login/page.tsx) and [src/components/dashboard-shell.tsx](../src/components/dashboard-shell.tsx).
   - Hardened JWT verification: pinned `algorithms: ["HS256"]`, enforced runtime `UserRole` validation and non-empty claims, failed closed when `AUTH_SECRET` is missing/whitespace in production, and prevented empty-string 0-byte key failures in development.
   - Added [tests/unit/auth-token.test.ts](../tests/unit/auth-token.test.ts) and [tests/unit/middleware.test.ts](../tests/unit/middleware.test.ts) and expanded [tests/unit/auth-redirect.test.ts](../tests/unit/auth-redirect.test.ts) (92/92 unit tests & `next build` passing).
18. **Deal & Deliverable Domain Invariant Fixes (2026-12-28)**:
   - Hardened [src/modules/deals/deal-module.ts](../src/modules/deals/deal-module.ts) and [src/modules/deals/state-machine.ts](../src/modules/deals/state-machine.ts): enforced `campaign.status === "open"` on `revisePitch` (`draft -> submitted`) and blocked resubmission on `archived` campaigns; switched Deal Lock `spentBudget` updates to atomic SQL increments; released committed `spentBudget` with `DEAL_REJECTED` audit logs when cancelling an `active` Deal; separated `FORBIDDEN` (role denied) vs `CONFLICT` (invalid status transition) in `reviewDeal` via `isDealTransitionDefined`.
   - Hardened [src/modules/deliverables/deliverable-module.ts](../src/modules/deliverables/deliverable-module.ts) and [src/modules/deliverables/schemas.ts](../src/modules/deliverables/schemas.ts): rejected empty `{}` `updateDeliverable` payloads, guarded `toggleRevisionNote` to `in_review`/`revision_requested` deliverables, included `fieldErrors` details on `toggleRevisionNote` validation errors, and returned `existingPayout ?? createdPayout` on idempotent `verify_live` cascades.
   - Expanded [tests/unit/deal-module.test.ts](../tests/unit/deal-module.test.ts) and [tests/unit/deliverable-module.test.ts](../tests/unit/deliverable-module.test.ts) (95/95 unit tests & `next build` passing).
19. **Finance, Documents, Analytics & Media Kit Correctness Fixes (2026-12-28)**:
   - Enforced Draft Privacy (`canViewDeal` -> `NOT_FOUND`) in `financeModule.{issueInvoice,confirmPayout}` ([finance-module.ts](../src/modules/finance/finance-module.ts)), added a defensive `deal.status === "draft"` guard in `documentModule.verifyByHash`, and unified `renderPdf`'s `NOT_FOUND` error message ([document-module.ts](../src/modules/documents/document-module.ts)).
   - Updated `buildCampaignBudgetData` ([metrics.ts](../src/modules/analytics/metrics.ts)) and Financial Ledger Export ([finance-module.ts](../src/modules/finance/finance-module.ts)) to surface unclamped Soft Budget Overrun (`utilizationPct` + `overrunAmount` / `Overrun (IDR)` column) and prefer persisted `payout` amounts across all visible deals.
   - Resolved the partial-update Media Kit quirk in [media-kit/schemas.ts](../src/modules/media-kit/schemas.ts) and [media-kit-module.ts](../src/modules/media-kit/media-kit-module.ts) so omitted `bio`/`youtubeHandle`/`youtubeChannelId` preserve stored values while explicit `""`/`null` clears handles; added `fieldErrors` details on `syncYouTube` validation errors.
   - Hardened [youtube-sync.ts](../src/server/services/youtube-sync.ts) against non-numeric YouTube API stats (`NaN` guards before division) and empty `channel.id` fallback (`"UC_UNKNOWN"`).
   - Added regression tests across [finance-module.test.ts](../tests/unit/finance-module.test.ts), [document-module.test.ts](../tests/unit/document-module.test.ts), [media-kit-module.test.ts](../tests/unit/media-kit-module.test.ts), and [phase4-finance.test.ts](../tests/unit/phase4-finance.test.ts) (98/98 unit tests & `next build` passing).
20. **SQLite Uniqueness, Monotonic Numbering & Seed Parity (2026-12-28)**:
   - Added composite `uniqueIndex("documents_deal_type_uniq")` on `documents(dealId, docType)` in [src/server/db/schema.ts](../src/server/db/schema.ts) and mirrored it in [tests/helpers/test-db.ts](../tests/helpers/test-db.ts). Verified and documented that `@libsql/client` enables `PRAGMA foreign_keys = ON` per connection by default ([src/server/db/index.ts](../src/server/db/index.ts)).
   - Replaced `COUNT(*) + 1` numbering in [deal-module.ts](../src/modules/deals/deal-module.ts) and [document-module.ts](../src/modules/documents/document-module.ts) with prefix-scoped `MAX + 1` helpers (`computeNextSequence`, `extractTrailingSequence`, `getUniqueConstraintMessage`) in [numbering.ts](../src/modules/documents/numbering.ts) plus bounded retry on SQLite `UNIQUE` conflicts (including idempotent recovery on concurrent `(deal_id, doc_type)` races).
   - Aligned [src/server/db/seed.ts](../src/server/db/seed.ts) and [src/lib/demo-constants.ts](../src/lib/demo-constants.ts) with domain invariants (`cmp_1.spentBudget: 24_500_000`, `cmp_2.spentBudget: 18_000_000`, `DF-2026-001`..`003`, `MOU/DF/2026/01/0001`, `MOU/DF/2026/02/0002`, and canonical `activityLogs` actions).
   - Added deletion-safe numbering, unique index, and FK cascade tests in [deal-module.test.ts](../tests/unit/deal-module.test.ts) and [document-module.test.ts](../tests/unit/document-module.test.ts) (`db:push`, `db:seed`, 100/100 unit tests & `next build` passing).
21. **Shared Domain Primitives & HTTP Adapter Cleanup (2026-12-28)**:
   - Created framework-agnostic `src/modules/shared/` ([result.ts](../src/modules/shared/result.ts), [schemas.ts](../src/modules/shared/schemas.ts), [ids.ts](../src/modules/shared/ids.ts), [audit.ts](../src/modules/shared/audit.ts), [index.ts](../src/modules/shared/index.ts)) providing `ModuleResult<T>`, `ModuleActor`, `ok`/`fail`/`validationFail` (using Zod v4 `z.flattenError`), `httpUrlSchema` (`z.url()`), `isoDateSchema` (`z.iso.date()`), `generateEntityId` (48-bit hex), and typed `recordActivityLog`.
   - Moved `calculatePayout` to [src/modules/finance/payout.ts](../src/modules/finance/payout.ts) (re-exported by `deals/state-machine.ts` for compatibility), derived `updatePitchSchema` via `.omit({ campaignId: true })`, and deduplicated all five write modules (`deals`, `deliverables`, `finance`, `documents`, `media-kit`).
   - Deleted pass-through `src/app/api/deals/_http.ts`, unified binary download headers (`X-Content-Type-Options: nosniff`, sanitized `Content-Disposition`) via `binaryResultToResponse` + `resolvePublicAppBaseUrl` + `parseOptionalJsonBody` in [module-result.ts](../src/server/http/module-result.ts), and updated PDF, Excel export, and YouTube sync route adapters.
   - Added [tests/unit/module-result.test.ts](../tests/unit/module-result.test.ts) (108/108 unit tests & `next build` passing).
22. **Deep Campaign Module & Ownership/Overrun Invariants (2026-12-28)**:
   - Updated [GLOSSARY.md](../GLOSSARY.md) with `Campaign Ownership` and `Archived Campaign Lock` invariants.
   - Implemented [src/modules/campaigns/campaign-module.ts](../src/modules/campaigns/campaign-module.ts) and [index.ts](../src/modules/campaigns/index.ts) (`createCampaignModule({ db, now? })` + default `campaignModule`) with 3 entry points (`listCampaigns`, `createCampaign`, `updateCampaign`) enforcing strict `existing.brandAdminId === actor.id` ownership, `canTransitionCampaign` (making `archived` read-only), Soft Budget Overrun-compatible budget floors, real calendar dates (`isoDateSchema`), and non-empty `PATCH` validation ([campaigns/schemas.ts](../src/modules/campaigns/schemas.ts)).
   - Reduced [api/campaigns/route.ts](../src/app/api/campaigns/route.ts) and [api/campaigns/[id]/route.ts](../src/app/api/campaigns/%5Bid%5D/route.ts) to thin HTTP adapters and added `:memory:` SQLite tests ([tests/unit/campaign-module.test.ts](../tests/unit/campaign-module.test.ts), 112/112 unit tests & `next build` passing).
23. **Deep Auth Module & Canonical Demo Switch (2026-12-28)**:
   - Implemented [src/modules/auth/schemas.ts](../src/modules/auth/schemas.ts), [auth-module.ts](../src/modules/auth/auth-module.ts), and [index.ts](../src/modules/auth/index.ts) (`createAuthModule({ db, isDemoMode, demoAccountEmails? })` + default `authModule`) with `loginWithPassword` (trimmed case-insensitive email, bcrypt verification, unified 401 message, safe redirect) and `switchDemoRole` (dynamic `isDemoMode` gate, canonical demo email pinning with deterministic fallback, safe redirect).
   - Reduced [api/auth/login/route.ts](../src/app/api/auth/login/route.ts) and [api/auth/demo-switch/route.ts](../src/app/api/auth/demo-switch/route.ts) to thin HTTP adapters, normalized [api/auth/me/route.ts](../src/app/api/auth/me/route.ts) 401 envelope to `{ error: "Unauthorized" }`, and added `:memory:` SQLite tests ([tests/unit/auth-module.test.ts](../tests/unit/auth-module.test.ts), 116/116 unit tests & `next build` passing).
24. **Document, Media Kit & Workspace Seam Cleanup (2026-12-28)**:
   - Unified transactional document issuance through `DocumentModule.issueInTx` (making `issueDocumentInTx` private inside [document-module.ts](../src/modules/documents/document-module.ts) and wiring [deal-module.ts](../src/modules/deals/deal-module.ts) and [finance-module.ts](../src/modules/finance/finance-module.ts) onto `createDocumentModule({ db, now }).issueInTx`), and deduplicated deal context lookups inside `document-module.ts`.
   - Moved `pdf-generator.tsx` into [src/modules/documents/pdf-generator.tsx](../src/modules/documents/pdf-generator.tsx) using `resolveVerificationFinancials` and shared verification formatters, eliminating sideways imports from `src/modules/` into `src/server/services/`.
   - Inverted the Media Kit -> YouTube seam by moving `YouTubeSyncResult` into [media-kit-module.ts](../src/modules/media-kit/media-kit-module.ts) (exported by [media-kit/index.ts](../src/modules/media-kit/index.ts)) and having [youtube-sync.ts](../src/server/services/youtube-sync.ts) import from the module.
   - Upgraded [workspace-queries.ts](../src/modules/workspace/workspace-queries.ts) to O(D + N) `Map` grouping, deterministic ordering on `deliverables` and `revisionNotes`, and creator-role guarding in `getCreatorMediaKit`; rewired `financeModule.exportFinancialReport` onto `createWorkspaceQueries({ db })` (116/116 unit tests & `next build` passing).
25. **Drift-Proof SQLite Test Harness & Shared Fixtures (2026-12-28)**:
   - Replaced the hand-written 115-line SQL DDL mirror in [tests/helpers/test-db.ts](../tests/helpers/test-db.ts) with cached live DDL generated directly from `src/server/db/schema.ts` via `drizzle-kit/api` (`generateSQLiteDrizzleJson` + `generateSQLiteMigration`), eliminating schema drift in `:memory:` tests.
   - Created [tests/helpers/fixtures.ts](../tests/helpers/fixtures.ts) (`TEST_ACTORS`, `seedUsers`, `seedCreatorProfile`, `seedCampaign`, `seedDeal`, `seedDeliverable`, `seedRevisionNote`, `seedDocument`, `seedPayout`, `seedActivityLog`) and migrated all 7 SQLite module suites (`deal`, `deliverable`, `document`, `finance`, `media-kit`, `workspace-queries`, `campaign`), removing ~650 lines of duplicated test setup boilerplate (116/116 unit tests & `next build` passing).
26. **Replace-Don't-Layer Test Consolidation & Tooling Hygiene (2026-12-28)**:
   - Relocated all unique edge coverage to owning module interfaces ([deal-module.test.ts](../tests/unit/deal-module.test.ts), [deliverable-module.test.ts](../tests/unit/deliverable-module.test.ts), [document-module.test.ts](../tests/unit/document-module.test.ts), [finance-module.test.ts](../tests/unit/finance-module.test.ts), [media-kit-module.test.ts](../tests/unit/media-kit-module.test.ts)), added dedicated [analytics-metrics.test.ts](../tests/unit/analytics-metrics.test.ts) and [format.test.ts](../tests/unit/format.test.ts), and deleted the 5 redundant shallow suites (`phase2-domain`, `phase3-deliverables`, `phase4-finance`, `deal-visibility`, `document-verification`) plus internal helper `shouldAdvanceDealToFinance`.
   - Hardened [src/lib/format.ts](../src/lib/format.ts) with cached `Intl.NumberFormat` instances, `Number.isFinite` guards, and `triliun` support in `terbilangIDR`.
   - Added `"typecheck": "tsc --noEmit"` and `"test:watch": "vitest"` to [package.json](../package.json), ignored `.agents/**` in [eslint.config.mjs](../eslint.config.mjs) (achieving 0 lint errors and 0 warnings), and broadened [vitest.config.ts](../vitest.config.ts) `include` to `tests/**/*.test.ts` (`typecheck`, 92/92 unit tests, 0-warning `lint`, & `next build` passing).
27. **Client API Seam, TanStack Query Provider & Pragmatic Atomic UI Primitives (2026-12-28)**:
   - Added [src/lib/url.ts](../src/lib/url.ts) (`safeHref`), [src/lib/client-api.ts](../src/lib/client-api.ts) (`apiRequest`, `ApiClientError`, `extractErrorMessage`, `extractFieldErrors`), [src/lib/labels.ts](../src/lib/labels.ts) (canonical `DELIVERABLE_TYPE_LABELS`, `PAYOUT_STATUS_LABELS`, `ROLE_LABELS`), and shared cached UTC date formatters (`formatShortDate`, `formatDateTime`) in [src/lib/format.ts](../src/lib/format.ts).
   - Wired `@tanstack/react-query` via [src/components/providers/query-provider.tsx](../src/components/providers/query-provider.tsx) in [src/app/layout.tsx](../src/app/layout.tsx) and created domain query/mutation hooks in `src/hooks/` ([use-auth-mutations.ts](../src/hooks/use-auth-mutations.ts), [use-campaign-queries.ts](../src/hooks/use-campaign-queries.ts), [use-finance-mutations.ts](../src/hooks/use-finance-mutations.ts)).
   - Built pragmatic atomic UI primitives in `src/components/ui/` ([button.tsx](../src/components/ui/button.tsx), [form-field.tsx](../src/components/ui/form-field.tsx), [alert-banner.tsx](../src/components/ui/alert-banner.tsx), [external-link.tsx](../src/components/ui/external-link.tsx), [surface-card.tsx](../src/components/ui/surface-card.tsx), [modal-dialog.tsx](../src/components/ui/modal-dialog.tsx), [index.ts](../src/components/ui/index.ts)) and added `PayoutStatusBadge` to [status-badge.tsx](../src/components/status-badge.tsx).
   - Added [tests/unit/url.test.ts](../tests/unit/url.test.ts) and [tests/unit/client-api.test.ts](../tests/unit/client-api.test.ts) (`typecheck`, 97/97 unit tests, 0-warning `lint`, & `next build` passing).

---

## 4. Antrean Pekerjaan Berikutnya (Next Phases)

### Fase 2: Campaign CRUD, Media Kit Sync & Pitching Flow *(DONE)*
- [x] API & UI **Create / Edit / Close Campaign** untuk `brand_admin` (`/brand`) — [route.ts](../src/app/api/campaigns/route.ts), [[id]/route.ts](../src/app/api/campaigns/[id]/route.ts), [brand-campaigns-manager.tsx](../src/components/brand-campaigns-manager.tsx)
- [x] API & UI **Media Kit Editor + YouTube Data API v3 Sync** (dengan mock fallback jika `YOUTUBE_API_KEY` kosong) untuk `creator` — [youtube-sync.ts](../src/server/services/youtube-sync.ts), [media-kit/route.ts](../src/app/api/media-kit/route.ts), [sync-youtube/route.ts](../src/app/api/media-kit/sync-youtube/route.ts), [creator-media-kit-panel.tsx](../src/components/creator-media-kit-panel.tsx)
- [x] API & UI **Submit Pitch** (Zod discriminated schema: `draft` vs `submitted` + auto-capture `mediaKitSnapshotJson`) dari halaman Explore Campaigns — [deals/schemas.ts](../src/modules/deals/schemas.ts), [deals/route.ts](../src/app/api/deals/route.ts), [deals/[id]/route.ts](../src/app/api/deals/[id]/route.ts), [creator-explore-campaigns.tsx](../src/components/creator-explore-campaigns.tsx)
- [x] API & UI **Pitch Review & Negotiation** (`submitted` → `returned` dengan alasan / `rejected` / `active` oleh `brand_admin` yang otomatis menerbitkan dokumen MoU + nomor surat + `verifyHash` + `activity_logs`) — [numbering.ts](../src/modules/documents/numbering.ts), [review/route.ts](../src/app/api/deals/[id]/review/route.ts), [deal-review-panel.tsx](../src/components/deal-review-panel.tsx)
- [x] Tambah unit test untuk validasi schema pitching & auto-document numbering — [phase2-domain.test.ts](../tests/unit/phase2-domain.test.ts) (17/17 unit tests passed)

### Fase 3: Unified Deal Room Interaktif & Deliverable Revision Loop *(DONE)*
- [x] API & UI tambah/edit deliverable pada deal `active` — [deals/[id]/deliverables/route.ts](../src/app/api/deals/[id]/deliverables/route.ts), [deliverables/[id]/route.ts](../src/app/api/deliverables/[id]/route.ts), [deal-deliverables-panel.tsx](../src/components/deal-deliverables-panel.tsx)
- [x] Creator submit `draftUrl` (`pending` → `in_review`) dan `liveUrl` (`approved` → submit live proof) — [deliverables/[id]/submit/route.ts](../src/app/api/deliverables/[id]/submit/route.ts)
- [x] Campaign Manager tambah **Timestamped Revision Notes** (`in_review` → `revision_requested`), Creator centang **Resolve** lalu resubmit (`revision_requested` → `in_review`) — [deliverables/[id]/notes/route.ts](../src/app/api/deliverables/[id]/notes/route.ts), [revision-notes/[id]/route.ts](../src/app/api/revision-notes/[id]/route.ts)
- [x] Campaign Manager approve & verify live (`live_verified`); otomatis transisi deal ke `ready_for_finance` + buat record `payouts` saat semua deliverable `live_verified` — [deliverables/[id]/review/route.ts](../src/app/api/deliverables/[id]/review/route.ts), [phase3-deliverables.test.ts](../tests/unit/phase3-deliverables.test.ts) (23/23 unit tests passed)

### Fase 4: Document Engine (PDF MoU/Invoice + QR), Finance & Polish *(DONE)*
- [x] Install `@react-pdf/renderer`, `qrcode`, `@types/qrcode`, `exceljs`, `recharts`
- [x] Endpoint download PDF **MoU** & **Invoice** (berisi nomor dokumen, *Terbilang*, PPh 2.5%, dan QR Code menuju `/verify/[hash]`) — [pdf-generator.tsx](../src/server/services/pdf-generator.tsx), [documents/[id]/pdf/route.ts](../src/app/api/documents/[id]/pdf/route.ts)
- [x] Aksi Finance: terbitkan Invoice, input bukti transfer, konfirmasi `paid` — [issue-invoice/route.ts](../src/app/api/payouts/[dealId]/issue-invoice/route.ts), [pay/route.ts](../src/app/api/payouts/[dealId]/pay/route.ts), [finance-payout-manager.tsx](../src/components/finance-payout-manager.tsx)
- [x] Ekspor laporan keuangan Excel (`exceljs`) + grafik analytics (`recharts`) — [finance/export/route.ts](../src/app/api/finance/export/route.ts), [analytics-charts.tsx](../src/components/analytics-charts.tsx), [finance/page.tsx](../src/app/(dashboard)/finance/page.tsx), [phase4-finance.test.ts](../tests/unit/phase4-finance.test.ts) (27/27 unit tests passed)
- [ ] *(Opsional)* E2E test 4-role dengan Playwright
