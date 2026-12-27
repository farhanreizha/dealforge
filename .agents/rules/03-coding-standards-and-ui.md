---
description: TypeScript, Zod v4, React 19 / Next.js App Router UI conventions, and security coding standards for DealForge.
---

# Coding Standards & UI Rules

## 1. Language & Naming Conventions

- **English Everywhere**: Write all new code, types, comments, error messages, test cases, commit messages, and UI copy in clear, concise **English**.
  - Exception: Preserve Indonesian Rupiah (`formatIDR`) and `terbilangIDR` formatting utilities in `src/lib/format.ts` for financial/legal document outputs.
- **File Naming**: Use `kebab-case` for files and folders (e.g., `state-machine.ts`, `dashboard-shell.tsx`, `demo-role-switcher.tsx`).
- **Identifiers**: `PascalCase` for React components, types, and interfaces; `camelCase` for functions and variables; `SCREAMING_SNAKE_CASE` for module-level constants.

---

## 2. TypeScript & Zod v4 Standards

- `tsconfig.json` runs with `"strict": true`.
  - **No `any`**: Use `unknown` with narrowing, or derive types from Drizzle (`typeof table.$inferSelect`, `typeof table.$inferInsert`) and Zod (`z.infer<typeof schema>`).
  - Use `import type` for type-only imports.
- **Zod v4 Awareness**:
  - The project uses `zod@^4.6.x`. Verify Zod v4 APIs before using deprecated v3 syntax (e.g., prefer `z.discriminatedUnion(...)`, `schema.safeParse(...)`, and standard error formatting via `parsed.error.flatten()` or `parsed.error.issues`).
- **Pure Domain Logic**:
  - Put reusable validation schemas, document number generators, and state transition helpers in `src/modules/` so they can be imported by both server handlers and Vitest unit tests.

---

## 3. Next.js 15 & React 19 UI Conventions

- **Server Components by Default**:
  - Keep pages and data-loading wrappers as React Server Components (RSC).
  - Add `"use client"` only to leaf interactive components (forms, dialogs, action buttons, filters, charts).
- **Next.js 15 Async Request APIs**:
  - Always `await params`, `await searchParams`, and `await cookies()` in App Router pages, layouts, and Route Handlers.
- **Reuse Shared UI Building Blocks**:
  - Reuse `DashboardShell` (`src/components/dashboard-shell.tsx`), `StatusBadge` (`src/components/status-badge.tsx`), `DemoRoleSwitcher` (`src/components/demo-role-switcher.tsx`), and `cn()` (`src/lib/utils.ts`).
  - Style with Tailwind CSS v4 utility classes consistent with the existing clean slate/indigo visual design.
- **Icons (`lucide-react`)**:
  - Only import icons verified to exist in the installed `lucide-react` version. Avoid brand icons (`Youtube`, `Instagram`, etc.); use generic icons (`PlayCircle`, `Video`, `Globe`, `Link2`, `FileText`, etc.).
- **User Feedback**:
  - Every interactive mutation button must show loading/disabled state while pending, display clear validation or server error messages, and refresh server data (`router.refresh()` or `revalidatePath()`) on success.

---

## 4. Security & Data Hygiene

- **Never Expose Secrets or Hashes**: Never return `passwordHash` or raw JWT tokens in API responses or serialized RSC props.
- **URL Validation**: Validate user-submitted URLs (`draftUrl`, `liveUrl`, `proofUrl`, `avatarUrl`) with Zod to allow only `http://` or `https://` protocols (reject `javascript:` or `data:` URLs).
- **Safe JSON Parsing**: Always wrap `JSON.parse(...)` on DB `*Json` fields in a helper with `try/catch`.
- **Environment Variables**: Only expose non-sensitive config with `NEXT_PUBLIC_*`. Keep `AUTH_SECRET`, `DATABASE_URL`, and `YOUTUBE_API_KEY` strictly server-side.
