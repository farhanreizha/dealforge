---
description: Repository architecture, module boundaries, mutation patterns, and stack guardrails for DealForge.
---

# Architecture & Stack Rules

## 1. Repository Layout & Layer Boundaries

Respect the existing directory structure and keep responsibilities cleanly separated:

| Path | Responsibility |
| :--- | :--- |
| `src/app/` | Next.js App Router pages, layouts, and API Route Handlers (`/api/...`). Keep pages thin; delegate data fetching and business logic to `src/server/` and `src/modules/`. |
| `src/app/(dashboard)/` | Authenticated role dashboards (`/creator`, `/manager`, `/brand`, `/finance`) and unified Deal Room (`/deals/[id]`). |
| `src/app/verify/[hash]/` | Public (unauthenticated) QR document verification route. |
| `src/components/` | Reusable UI components (`dashboard-shell.tsx`, `demo-role-switcher.tsx`, `status-badge.tsx`, and feature components). |
| `src/modules/` | Pure domain logic, state machines, Zod validation schemas, and calculators (e.g., `src/modules/deals/state-machine.ts`). Must remain framework-agnostic and easily unit-testable with Vitest. |
| `src/server/db/` | Drizzle ORM schema (`schema.ts`), LibSQL client (`index.ts`), and idempotent seeder (`seed.ts`). |
| `src/server/auth/` | JWT session signing/verification (`jose`), cookie helpers, and RBAC guards (`session.ts`). |
| `src/server/services/` | Server-side data access, orchestration, and mutations (e.g., `dashboard-data.ts`). |
| `src/lib/` | Shared pure utilities (`format.ts`, `utils.ts`). |
| `tests/unit/` | Vitest unit tests covering domain logic, state transitions, schemas, and calculators. |

### Import Direction Rules
- `src/modules/` and `src/lib/` must **not** import from `src/app/` or React UI components.
- Client Components (`"use client"`) must **never** import from `src/server/` (except `import type` from `src/server/db/schema` or `src/server/auth/session`).
- Always use the `@/*` path alias (`./src/*`) for internal imports across directories.

---

## 2. Mutation Pattern Policy (Flexible per Feature)

You may choose **either** Next.js **Route Handlers** (`src/app/api/.../route.ts`) **or** **Server Actions** (`"use server"`), whichever is cleanest and most maintainable for the specific feature:

- **Prefer Route Handlers** for: auth endpoints, external API syncs, file/PDF/Excel downloads, public verification endpoints, and JSON APIs consumed by TanStack Query.
- **Prefer Server Actions** (or Route Handlers) for: form mutations tied directly to dashboard pages when `revalidatePath()` keeps UI state simplest.

Regardless of which pattern you choose, **every mutation MUST enforce**:
1. **Authentication & RBAC** via `getSessionUser()` / `requireSessionUser()` on the server.
2. **Input Validation** using **Zod v4** (`zod`) schemas before touching the database.
3. **Domain State Machine Check** (`canTransitionDeal` / `canTransitionDeliverable`) whenever changing deal or deliverable status.
4. **Audit Trail Entry** in `activity_logs` for every deal-related state change or significant action.
5. **Consistent Error Handling** (clear HTTP status codes `400`/`401`/`403`/`404`/`409` for Route Handlers, or typed `{ ok: false, error: string }` result objects for Server Actions).

---

## 3. Stack & Tooling Constraints

- **Next.js**: `15.5.x` App Router (`dev` uses `--turbopack`; `build` MUST NOT use `--turbopack`).
- **Database**: Drizzle ORM (`drizzle-orm`) + `@libsql/client` pointing to `file:./local.db` locally. Keep SQL compatible with SQLite/LibSQL.
- **Next Config (`next.config.ts`)**: Always preserve `serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"]`.
- **Testing**: `vitest@3` with `tsconfig.json` `@types/node@^20`. Do not upgrade Vitest to v4/v5 unless `@types/node` is intentionally upgraded with user approval.
- **External Integrations**: Any external API integration (such as YouTube Data API v3) **must** include a deterministic mock/fallback mode when the API key env var is missing so the demo works seamlessly offline/locally.
- **Demo Mode Guard**: Demo-only features (such as `/api/auth/demo-switch` and `DemoRoleSwitcher`) must respect `NEXT_PUBLIC_DEMO_MODE`.
