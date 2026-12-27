---
description: Anti-hallucination checklist, forbidden patterns, testing requirements, and verification gate for DealForge.
---

# Anti-Hallucination & Verification Rules

## 1. Pre-Coding Verification Checklist

Before writing or modifying code for any task, verify these facts directly from the workspace:

- [ ] Read `docs/PROGRESS.md` to confirm current phase, completed items, and open queue.
- [ ] Read `src/server/db/schema.ts` before writing any Drizzle query, insert, update, or type referencing DB tables.
- [ ] Check `package.json` before importing any library or running any npm script.
- [ ] Check existing exports in `src/modules/`, `src/server/`, `src/lib/`, and `src/components/` before creating new files.
- [ ] Verify `lucide-react` icon names against existing usages or `node_modules/lucide-react` before importing new icons.

---

## 2. Forbidden Patterns (Hard Stops)

1. **No Invented Identifiers**: Never invent DB column names, enum values, env vars, API routes, or package exports from memory.
2. **No Silent Guardrail Changes**: Never change `npm run build` to `--turbopack`, remove `serverExternalPackages` from `next.config.ts`, or upgrade `vitest` past v3 without explicit user consent.
3. **No Unvalidated Mutations**: Never write to the database without server-side session auth, role check, and Zod validation.
4. **No State Machine Bypass**: Never update `deals.status` or `deliverables.status` directly without validating via `canTransitionDeal` / `canTransitionDeliverable`.
5. **No Unverified Claims**: Never report "build passed" or "tests passed" without actually executing the commands after your final edit.
6. **No Destructive DB/Git Actions**: Never delete `local.db` unexpectedly or run destructive git commands without user confirmation.

---

## 3. Testing Requirements

- **Unit Tests (`tests/unit/*.test.ts`)**:
  - Whenever adding or modifying domain logic (state transitions, Zod schemas, payout calculators, document number generators, snapshot builders), add or update Vitest unit tests.
  - Keep unit tests fast, deterministic, and independent of external network calls.
- **Verification Gate (Mandatory Before Completion)**:
  1. If `src/server/db/schema.ts` or `src/server/db/seed.ts` changed:
     ```powershell
     npm run db:push
     npm run db:seed
     ```
  2. Always run after any code change:
     ```powershell
     npm test
     npm run build
     ```
  3. If any step fails, fix all reported errors (TypeScript, ESLint, Next.js build, or Vitest) and re-run until every check exits with code `0`.

---

## 4. Handoff & Documentation Discipline

After completing a feature or phase:
1. Update `docs/PROGRESS.md`:
   - Check off completed items under the active phase.
   - Update `Last Updated` and `Current Phase` if a phase completes.
   - Record any new technical caveats or architectural decisions so the next agent session does not repeat past mistakes.
2. Keep responses concise and include clickable file references for modified files and verification results.
