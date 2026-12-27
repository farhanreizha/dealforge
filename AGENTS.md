---
description: Core workspace rules, session workflow, anti-hallucination protocol, and stack guardrails for DealForge.
---

# DealForge — Workspace Rules (`AGENTS.md`)

> **Project**: DealForge — Creator & Brand Sponsorship Deal Room  
> **Stack**: Next.js 15.5 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Drizzle ORM + SQLite (`@libsql/client`) · Zod v4 · `jose` + `bcryptjs` · Vitest v3

This file is the primary rulebook for all AI agents working in this repository. Detailed domain and engineering standards live in `.agents/rules/` and must be followed alongside this file.

---

## 1. Mandatory Session Workflow

1. **Start of Session — Ground Yourself First**
   - Always read `docs/PROGRESS.md` before planning or writing code to verify the current phase, completed work, known technical constraints, and next queue items.
   - Consult `docs/blueprint_mvp_dealforge.md` when clarifying product scope, roles, or workflow requirements.
2. **During Implementation — Stay Verified & Branched**
   - Always create a dedicated Git branch (`feat/...`, `fix/...`, etc.) before starting any new feature or bug fix — never commit feature/fix work directly to `main`.
   - Follow the modular rules in `.agents/rules/` before modifying database, auth, domain logic, API/Server Actions, or UI.
3. **End of Task — Verification Gate, Mandatory Commit, Push & Pull Request**
   - Run the mandatory verification gate before committing or reporting completion (see Section 5).
   - Update `docs/PROGRESS.md` whenever a feature, checklist item, or phase is completed, or when a new technical constraint is discovered.
   - **Mandatory Commit, Push & Pull Request**: Once a feature, bug fix, or scoped task is complete and verified, you **must**:
     1. Commit the changes on its dedicated branch using **Conventional Commits** (`<type>(<scope>): <imperative summary>` in English).
     2. Push the branch to `origin` (`git push -u origin <branch-name>`).
     3. Open a Pull Request targeting `main` (without auto-merging) and share the PR URL in your final handoff.

---

## 2. Language Standard

- **All workspace artifacts going forward MUST be written in English**:
  - Rules, technical docs updates, code, identifiers, types, comments, error messages, test descriptions, commit messages, and new UI copy.
- **Domain Exception**:
  - Currency formatting in Indonesian Rupiah (`formatIDR`) and Indonesian spelled-out currency (`terbilangIDR`) in `src/lib/format.ts` remain intact as required by the sponsorship MoU/Invoice domain.

---

## 3. Strict Anti-Hallucination Protocol

Never guess or assume codebase details. Before writing or editing code, **verify directly from source files**:

1. **Database Schema**: Read `src/server/db/schema.ts` before referencing any table, column, enum, or relation.
2. **Dependencies**: Check `package.json` before importing any third-party package. Do not assume a package is installed.
3. **Icons (`lucide-react`)**: Never assume brand icons (e.g., `Youtube`, `Instagram`, `Tiktok`) exist in the installed `lucide-react` version. Verify or use generic icons (`PlayCircle`, `Video`, `ExternalLink`, etc.).
4. **Existing Helpers & Exports**: Check `src/lib/`, `src/modules/`, `src/server/`, and `src/components/` before creating duplicate utilities or components.
5. **Truthful Reporting**: Never claim tests, builds, or commands passed unless you actually ran them and observed exit code `0` in the current session.

---

## 4. Non-Negotiable Stack & Build Guardrails

Do **not** alter these configurations without explicit user approval:

1. **Production Build (`npm run build`)**: Must remain `next build` (without `--turbopack`). Next.js 15.5 with `--turbopack` fails to parse `@libsql/hrana-client`'s `LICENSE` file.
2. **`next.config.ts`**: Must keep `serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"]`.
3. **Vitest Version**: Keep `vitest` on `^3.x` while `@types/node` is `^20` (Vitest v5 requires `@types/node >=22`).
4. **Dependencies**: Do not install new npm packages unless clearly justified and aligned with the current phase roadmap in `docs/PROGRESS.md`.
5. **Auth & State Machine Integrity**: Never bypass `requireSessionUser()` / `getSessionUser()` or `src/modules/deals/state-machine.ts` for mutations.

---

## 5. Mandatory Verification Gate

Before reporting a task as complete, run the applicable commands and ensure all pass with zero errors:

```powershell
# Required whenever src/server/db/schema.ts or src/server/db/seed.ts changes:
npm run db:push
npm run db:seed

# Always required after code changes:
npm test
npm run build
```

If any command fails, fix all reported issues and re-run until green.

---

## 6. Modular Rules Index

Detailed rules are organized by domain under `.agents/rules/`:

- `.agents/rules/01-architecture-and-stack.md` — Folder structure, layer boundaries, mutation patterns, and dependency rules.
- `.agents/rules/02-domain-rbac-and-database.md` — 4-role RBAC, Drizzle schema conventions, workflow state machine, audit logs, and verifiable documents.
- `.agents/rules/03-coding-standards-and-ui.md` — TypeScript/Zod v4 standards, Next.js App Router & React 19 UI conventions, and security hygiene.
- `.agents/rules/04-anti-hallucination-and-verification.md` — Pre-coding checklist, forbidden patterns, testing standards, and handoff checklist.
- `.agents/rules/05-git-workflow-and-commits.md` — Mandatory feature/fix branching policy, Conventional Commits specification, and push + Pull Request workflow.
