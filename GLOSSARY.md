# DealForge Domain Glossary

Shared domain terms used across code, tests, and architecture reviews. When naming modules, interfaces, and seams, prefer these terms over generic labels.

---

## Core Entities & Concepts

- **Campaign**: A sponsorship brief published by a **Brand Admin** with a `totalBudget`, `spentBudget`, date window, and `status` (`open`, `closed`, `archived`). Only `open` Campaigns accept new Pitches.
- **Deal**: The end-to-end sponsorship agreement between a **Creator** and a **Campaign**, moving through `draft -> submitted -> returned | rejected | active -> ready_for_finance -> paid`.
- **Pitch**: A **Creator**'s sponsorship proposal for an `open` **Campaign**, saved as a `draft` or `submitted` for review, and revisable while in `draft` or `returned` status.
- **Media Kit**: A **Creator**'s live profile (niche, bio, YouTube handle and channel, subscribers, average views, engagement rate, rate card). It is edited by hand or refreshed from a **YouTube Stats Source**, and only a **Media Kit Snapshot** of it is ever frozen onto a **Deal**.
- **YouTube Stats Source**: The seam that supplies channel statistics for a **Media Kit** sync. The production adapter calls the YouTube Data API and falls back to deterministic mock stats when no API key is configured; tests inject a stub.
- **Media Kit Snapshot**: An immutable JSON capture of a **Creator**'s YouTube handle, niche, subscriber count, average views, engagement rate, and `capturedAt` timestamp frozen onto the **Deal** whenever a **Pitch** is submitted or resubmitted.
- **Deal Lock**: The **Brand Admin** decision transitioning a `submitted` **Deal** to `active`. Atomically finalizes `agreedAmount`, increments `campaign.spentBudget`, auto-issues a verifiable **MoU**, and records a `DEAL_LOCKED_MOU_ISSUED` audit log entry.
- **MoU (Memorandum of Understanding)**: A verifiable sponsorship agreement document (`docType: "mou"`) automatically issued on **Deal Lock** with a sequential `docNumber` (`MOU/DF/YYYY/MM/NNNN`) and public `verifyHash` (`df-mou-...`).
- **Deliverable**: A concrete content obligation (`youtube_video`, `reels`, `tiktok`, `story`, `blog`) attached to an `active` **Deal**, progressing through `pending -> in_review <-> revision_requested -> approved -> live_verified`.
- **Revision Note**: A timestamped feedback item (`MM:SS` or `HH:MM:SS`) attached to a **Deliverable** while `in_review` or `revision_requested`, with an `isResolved` flag toggled by the assigned **Creator** or a reviewer.
- **Payout**: The settlement record queued for **Finance** (`pending -> invoiced -> paid`) with gross amount, 2.5% PPh tax withholding, and net amount.
- **Invoice**: A verifiable financial settlement document (`docType: "invoice"`) issued by **Finance** with a sequential `docNumber` (`INV/DF/YYYY/MM/NNNN`), public `verifyHash` (`df-inv-...`), and gross/PPh/net breakdown.
- **Verifiable Document**: Either an **MoU** or an **Invoice** persisted in `documents` with a sequential `docNumber`, cryptographic `verifyHash`, QR-embedded PDF rendering, and live lookup in the **Public Verification Registry**.
- **Public Verification Registry**: The unauthenticated `/verify/[hash]` lookup resolving a **Verifiable Document**'s parties, status, and financial summary without exposing private fields (`proofUrl`, user credentials, or internal notes).
- **Workspace**: The role-scoped read model behind the dashboards and Deal Room. A **Workspace** read always takes a viewer, so **Draft Privacy** and **Creator** ownership are enforced where the data is read, never by the page.
- **Payout Settlement**: The **Finance** action confirming transfer proof (`proofUrl`), ensuring an **Invoice** exists, marking the **Payout** and **Deal** as `paid`, and writing `PAYOUT_CONFIRMED`.
- **Financial Ledger Export**: A two-sheet Excel (`.xlsx`) workbook generated for **Finance** or **Brand Admin** containing the Deals & Payouts Ledger (visible deals only) and Campaign Budget Utilization.

## Rules & Invariants

- **Draft Privacy**: A **Deal** in `draft` status is visible only to the **Creator** who owns it. Non-owners (including **Campaign Manager**, **Brand Admin**, and Finance) receive `NOT_FOUND` so draft existence is never disclosed.
- **Campaign Ownership**: A **Campaign** may only be updated by the **Brand Admin** who created it (`existing.brandAdminId === actor.id`).
- **Archived Campaign Lock**: Moving a **Campaign** to `archived` is terminal; an `archived` **Campaign** is read-only and rejects all edits and status transitions with `CONFLICT`.
- **Soft Budget Overrun**: On **Deal Lock**, `campaign.spentBudget` is incremented by the locked `agreedAmount` even when `spentBudget + agreedAmount` exceeds `campaign.totalBudget`. Overruns are permitted for Brand Admin discretion, surfaced in analytics, and never block editing an already-overrun Campaign's details (or raising its budget).
- **Active-Deal Deliverable Lock**: All **Deliverable** and **Revision Note** mutations (including resolving or reopening a **Revision Note**) are only permitted while the parent **Deal** is in `active` status.
- **Unresolved Note Gate**: A **Creator** cannot resubmit a `revision_requested` **Deliverable** until every attached **Revision Note** is marked `isResolved: true`.
- **Live Verification Cascade**: When a reviewer marks a **Deliverable** `live_verified` (requiring a submitted `liveUrl`) and all **Deliverables** on the **Deal** are `live_verified`, the **Deal** atomically transitions to `ready_for_finance` and a `pending` **Payout** is idempotently queued with 2.5% PPh math.
- **Idempotent Invoice Issuance**: Issuing an **Invoice** for a **Deal** that already has an **Invoice** and is already `invoiced` or `paid` returns the existing **Invoice** and **Payout** without creating duplicate documents or duplicate `INVOICE_ISSUED` audit logs.

## Roles

- **Creator**: Authors and revises their own **Pitches**, maintains their Media Kit, and submits Deliverables.
- **Campaign Manager**: Reviews submitted **Pitches** (`returned` / `rejected`), manages Deliverables, and runs the revision loop.
- **Brand Admin**: Owns **Campaigns**, reviews **Pitches**, and holds exclusive authority to execute **Deal Lock** (`active`).
- **Finance**: Issues Invoices and settles Payouts once all Deliverables are verified (`ready_for_finance -> paid`).
