---
description: Mandatory Git branching strategy, Conventional Commits specification, and Push + Pull Request workflow for DealForge.
---

# Git Workflow & Conventional Commits Rules

## 1. Mandatory Branching Policy

- **Never commit feature work or bug fixes directly to `main` (or `master`).**
- Before implementing any new feature, bug fix, refactor, or phase task, **always create and check out a dedicated branch** from the latest `main`:

```powershell
git checkout -b <type>/<short-kebab-description>
```

### Branch Naming Conventions

| Prefix | Use Case | Example |
| :--- | :--- | :--- |
| `feat/` | New feature or phase milestone | `feat/campaign-crud`, `feat/pdf-invoice-qr` |
| `fix/` | Bug fix or regression patch | `fix/verify-hash-prefix`, `fix/payout-tax-rounding` |
| `refactor/` | Code restructuring without behavior change | `refactor/deal-room-components` |
| `test/` | Adding or updating unit/E2E tests | `test/phase4-finance-coverage` |
| `docs/` | Documentation or workspace rules updates | `docs/workspace-rules`, `docs/update-progress` |
| `chore/` | Tooling, config, or dependency maintenance | `chore/configure-playwright` |

- Keep each branch focused on a single logical feature or fix.
- Verify the current branch (`git branch --show-current`) before staging or committing.

---

## 2. Conventional Commits Standard

All commit messages **must** follow the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/) format in **English**:

```text
<type>(<optional-scope>): <short imperative summary>

[optional body explaining what and why]

[optional footer(s), e.g., BREAKING CHANGE: ...]
```

### Allowed Types
- `feat`: A new user-facing feature or API capability.
- `fix`: A bug fix.
- `docs`: Documentation or rules changes only.
- `refactor`: Code change that neither fixes a bug nor adds a feature.
- `test`: Adding or updating tests.
- `perf`: Performance improvement.
- `style`: Formatting/whitespace changes with no logic impact.
- `build`: Build system or external dependency changes.
- `ci`: CI/CD configuration changes.
- `chore`: Maintenance tasks that do not modify `src/` or `tests/`.
- `revert`: Reverts a previous commit.

### Commit Message Rules
1. Use lowercase for `<type>` and `<scope>`.
2. Write the summary in English, imperative present tense ("add", "fix", "enforce" — not "added" or "fixes"), under 72 characters, with no trailing period.
3. Prefer domain scopes matching the codebase: `campaigns`, `media-kit`, `deals`, `deliverables`, `finance`, `pdf`, `auth`, `db`, `ui`, `rules`, `docs`.

### Good Examples
- `feat(campaigns): add brand campaign create, edit, and close APIs`
- `feat(pdf): generate verifiable MoU and invoice PDFs with QR codes`
- `fix(documents): use inv prefix for invoice verify hashes`
- `test(deliverables): add unit tests for URL validation and revision loop`
- `docs(rules): enforce git branching and conventional commits`

---

## 3. Mandatory Commit on Completion & History Hygiene

- **Mandatory Commit**: Whenever a feature, bug fix, or scoped task is completed and passes the verification gate, you **must** stage and commit all related changes on its dedicated branch using Conventional Commits before reporting the task as complete.
- Do not leave completed feature or fix work uncommitted in the working tree.
- Run the mandatory verification gate (`npm test` and `npm run build`, plus `npm run db:push` / `npm run db:seed` if schema/seed changed) **before** committing code changes.
- Verify `git status` after committing to ensure the working tree is clean (no unintended untracked or modified files left behind).
- Keep commits atomic and logically grouped — avoid mixing unrelated refactors with bug fixes.
- Never commit secrets or local artifacts (`.env`, `local.db`, `.next/`, `node_modules/`).
- Never push directly to `main` (or `master`), force-push (`git push --force`), or run destructive Git commands (`git reset --hard`, deleting branches) without explicit user approval.

---

## 4. Mandatory Push & Pull Request Workflow

After committing verified changes on your dedicated branch, you **must** publish the branch and open a Pull Request before reporting the task as complete:

1. **Push Branch to Remote (`origin`)**
   ```powershell
   git push -u origin <branch-name>
   ```
   - Never push directly to `main` (or `master`).
   - Never force-push (`--force` / `--force-with-lease`) without explicit user approval.

2. **Create a Pull Request Targeting `main`**
   - Open a PR from `<branch-name>` into `main` using GitHub CLI (`gh pr create --base main --title "<title>" --body "<body>"`) or the GitHub MCP tool (`create_pull_request`).
   - **PR Title**: Must follow Conventional Commits format in English (`<type>(<optional-scope>): <short imperative summary>`, under 72 characters, no trailing period).
   - **PR Description**: Must be written in English with concise structured sections:
     - **Summary**: Bullet points explaining what changed and why.
     - **Verification**: Exact commands executed and observed results (e.g., `npm test`, `npm run build`, or note if docs-only).
   - **Existing PR**: If an open PR already exists for the current branch, push the new commits to update it (and update the PR description if the scope changed) rather than opening a duplicate PR.

3. **Review & Merge Policy**
   - **Do not auto-merge the Pull Request.** Leave it open for user review and approval.
   - Always include the Pull Request URL in your final response.

4. **Blocked Remote / Auth Fallback**
   - If pushing or PR creation fails due to missing remote, authentication, or network restrictions, report the exact error and provide the ready-to-run `git push` and `gh pr create` commands.
