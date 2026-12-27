# DealForge Domain Glossary

Shared domain terms used across code, tests, and architecture reviews. When naming modules, interfaces, and seams, prefer these terms over generic labels.

---

## Core Entities & Concepts

- **Campaign**: A sponsorship brief published by a **Brand Admin** with a `totalBudget`, `spentBudget`, date window, and `status` (`open`, `closed`, `archived`). Only `open` Campaigns accept new Pitches.
- **Deal**: The end-to-end sponsorship agreement between a **Creator** and a **Campaign**, moving through `draft -> submitted -> returned | rejected | active -> ready_for_finance -> paid`.
- **Pitch**: A **Creator**'s sponsorship proposal for an `open` **Campaign**, saved as a `draft` or `submitted` for review, and revisable while in `draft` or `returned` status.
- **Media Kit Snapshot**: An immutable JSON capture of a **Creator**'s YouTube handle, niche, subscriber count, average views, engagement rate, and `capturedAt` timestamp frozen onto the **Deal** whenever a **Pitch** is submitted or resubmitted.
- **Deal Lock**: The **Brand Admin** decision transitioning a `submitted` **Deal** to `active`. Atomically finalizes `agreedAmount`, increments `campaign.spentBudget`, auto-issues a verifiable **MoU**, and records a `DEAL_LOCKED_MOU_ISSUED` audit log entry.
- **MoU (Memorandum of Understanding)**: A verifiable sponsorship agreement document (`docType: "mou"`) automatically issued on **Deal Lock** with a sequential `docNumber` (`MOU/DF/YYYY/MM/NNNN`) and public `verifyHash` (`df-mou-...`).

## Rules & Invariants

- **Draft Privacy**: A **Deal** in `draft` status is visible only to the **Creator** who owns it. Non-owners (including **Campaign Manager**, **Brand Admin**, and Finance) receive `NOT_FOUND` so draft existence is never disclosed.
- **Soft Budget Overrun**: On **Deal Lock**, `campaign.spentBudget` is incremented by the locked `agreedAmount` even when `spentBudget + agreedAmount` exceeds `campaign.totalBudget`. Overruns are permitted for Brand Admin discretion and surfaced in analytics.

## Roles

- **Creator**: Authors and revises their own **Pitches**, maintains their Media Kit, and submits Deliverables.
- **Campaign Manager**: Reviews submitted **Pitches** (`returned` / `rejected`), manages Deliverables, and runs the revision loop.
- **Brand Admin**: Owns **Campaigns**, reviews **Pitches**, and holds exclusive authority to execute **Deal Lock** (`active`).
- **Finance**: Issues Invoices and settles Payouts once all Deliverables are verified (`ready_for_finance -> paid`).
