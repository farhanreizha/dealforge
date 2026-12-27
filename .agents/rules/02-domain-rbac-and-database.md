---
description: RBAC 4-role model, Drizzle SQLite database conventions, workflow state machine, audit trail, and verifiable document rules.
---

# Domain, RBAC & Database Rules

## 1. Four-Role RBAC Model

DealForge enforces strict Separation of Duties across 4 roles defined in `USER_ROLES` (`src/server/db/schema.ts`):

| Role | Home Path | Core Responsibilities |
| :--- | :--- | :--- |
| `creator` | `/creator` | Manage Media Kit, browse open campaigns, submit/update pitches (`draft` / `submitted`), submit deliverable drafts & live URLs, resolve revision notes. |
| `campaign_manager` | `/manager` | Review submitted pitches (`returned` / `rejected`), manage deliverables, add timestamped revision notes (`revision_requested`), approve & verify live deliverables (`approved` / `live_verified`), advance deal to `ready_for_finance`. |
| `brand_admin` | `/brand` | Create/edit/close campaigns, approve & lock deals (`submitted` → `active`, auto-issuing MoU), oversee deliverables & campaign budget. |
| `finance` | `/finance` | Review `ready_for_finance` deals, issue Invoice PDFs with QR verification, record payout proof, mark deals `paid`, export financial reports. |

### RBAC Enforcement Rules
- **Edge Middleware (`src/middleware.ts`)** protects `/creator`, `/manager`, `/brand`, `/finance`, and `/deals` at the routing layer.
- **Never rely on middleware alone**: every Route Handler, Server Action, and sensitive Server Component **must** re-verify session and role via `getSessionUser()` or `requireSessionUser(allowedRoles)`.
- **Ownership Checks**:
  - A `creator` may only edit their own `creator_profiles`, own pitches/deals, and submit drafts/live URLs for their own deals.
  - A `brand_admin` may only manage campaigns they own (or organization-scoped campaigns as designed).
- **Never trust client-supplied identity**: Always take `actorId`, `creatorId`, `brandAdminId`, `authorId`, or `financeId` from the verified `SessionUser.id`.

---

## 2. Database Schema & Conventions (`src/server/db/schema.ts`)

Current 9 tables:
`users`, `creator_profiles`, `campaigns`, `deals`, `deliverables`, `revision_notes`, `documents`, `payouts`, `activity_logs`.

### Schema & Query Rules
1. **Verify Before Writing**: Always read `src/server/db/schema.ts` to confirm exact Drizzle property names (camelCase in TS, snake_case in SQL).
2. **IDs & Timestamps**:
   - Primary keys are `text("id").primaryKey()` (use `crypto.randomUUID()` or descriptive prefixed IDs for new records).
   - Timestamps are ISO-8601 strings (`new Date().toISOString()`).
3. **Monetary Values**:
   - Store all IDR amounts (`totalBudget`, `spentBudget`, `agreedAmount`, `grossAmount`, `taxAmount`, `netAmount`) as **integers** (never floating-point).
   - Use `calculatePayout(grossAmount, taxRate = 0.025)` from `src/modules/deals/state-machine.ts` for payout math.
4. **JSON Columns**:
   - Columns ending in `Json` (`rateCardJson`, `mediaKitSnapshotJson`, `metadataJson`, `payloadJson`) store serialized JSON strings. Always parse defensively with `try/catch` and fallback objects.
5. **Seed Idempotency (`src/server/db/seed.ts`)**:
   - The seeder must remain safely re-runnable (`npm run db:seed`) without creating duplicate rows or failing on unique constraints.
6. **Multi-Step Writes**:
   - When a business action updates multiple tables (e.g., locking a deal → updating `deals.status`, inserting MoU in `documents`, updating `campaigns.spentBudget`, inserting `activity_logs`), wrap the writes in a Drizzle transaction (`db.transaction(...)`) so state cannot become partially updated.

---

## 3. Workflow State Machine (`src/modules/deals/state-machine.ts`)

All status transitions **must** be validated through `canTransitionDeal(from, to, role)` and `canTransitionDeliverable(from, to, role)`:

- **Deal Lifecycle**:
  - `draft` → `submitted` (`creator`)
  - `submitted` → `returned` | `rejected` (`campaign_manager`, `brand_admin`) | `active` (`brand_admin`)
  - `returned` → `submitted` (`creator`) | `rejected` (`brand_admin`)
  - `active` → `ready_for_finance` (`campaign_manager`, `brand_admin`) | `rejected` (`brand_admin`)
  - `ready_for_finance` → `paid` (`finance`)
- **Deliverable Lifecycle**:
  - `pending` → `in_review` (`creator`)
  - `in_review` → `revision_requested` | `approved` (`campaign_manager`, `brand_admin`)
  - `revision_requested` → `in_review` (`creator`)
  - `approved` → `live_verified` (`campaign_manager`, `brand_admin`)

### Mandatory Side-Effects on Key Transitions
- **Pitch Submit (`draft`/`returned` → `submitted`)**: Capture an immutable `mediaKitSnapshotJson` from the creator's current `creator_profiles` record.
- **Pitch Return (`submitted` → `returned`)**: Require a non-empty `returnReason`.
- **Lock Deal (`submitted` → `active`)**: Auto-generate an MoU record in `documents` with a unique `docNumber` and `verifyHash`, and record an `activity_logs` entry.
- **All Deliverables `live_verified`**: Automatically transition the deal to `ready_for_finance`, create a `payouts` record using `calculatePayout()`, and log the transition in `activity_logs`.
- **Public Verification (`/verify/[hash]`)**: Must remain publicly accessible without authentication and must never leak sensitive internal fields (like user emails or password hashes).
