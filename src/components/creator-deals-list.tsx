"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  Wallet,
} from "lucide-react";
import { DealStatusBadge } from "@/components/status-badge";
import { formatIDR } from "@/lib/format";
import { getDealAttentionMeta } from "@/modules/creator/workspace";
import type {
  DealStatus,
  DeliverableStatus,
  PayoutStatus,
} from "@/server/db/schema";

export interface CreatorDealCardItem {
  id: string;
  code: string;
  title: string;
  status: DealStatus;
  pitchSummary: string;
  returnReason: string | null;
  agreedAmount: number;
  campaignBrandName: string | null;
  campaignTitle: string | null;
  deliverables: Array<{ id: string; status: DeliverableStatus }>;
  hasMoU: boolean;
  payout: { status: PayoutStatus; netAmount: number } | null;
}

type DealFilter = "all" | "needs_action" | "active" | "draft" | "finance";

interface Props {
  deals: CreatorDealCardItem[];
}

export function CreatorDealsList({ deals }: Props) {
  const [filter, setFilter] = useState<DealFilter>("all");

  const enrichedDeals = useMemo(() => {
    return deals
      .map((deal) => ({
        deal,
        meta: getDealAttentionMeta(deal),
      }))
      .sort((a, b) => a.meta.priorityRank - b.meta.priorityRank);
  }, [deals]);

  const counts = useMemo(() => {
    return {
      all: enrichedDeals.length,
      needs_action: enrichedDeals.filter((d) => d.meta.needsAction).length,
      active: enrichedDeals.filter((d) => d.deal.status === "active").length,
      draft: enrichedDeals.filter(
        (d) => d.deal.status === "draft" || d.deal.status === "returned"
      ).length,
      finance: enrichedDeals.filter(
        (d) =>
          d.deal.status === "ready_for_finance" || d.deal.status === "paid"
      ).length,
    };
  }, [enrichedDeals]);

  const filteredDeals = useMemo(() => {
    switch (filter) {
      case "needs_action":
        return enrichedDeals.filter((d) => d.meta.needsAction);
      case "active":
        return enrichedDeals.filter((d) => d.deal.status === "active");
      case "draft":
        return enrichedDeals.filter(
          (d) => d.deal.status === "draft" || d.deal.status === "returned"
        );
      case "finance":
        return enrichedDeals.filter(
          (d) =>
            d.deal.status === "ready_for_finance" || d.deal.status === "paid"
        );
      default:
        return enrichedDeals;
    }
  }, [enrichedDeals, filter]);

  const filterTabs: Array<{ id: DealFilter; label: string; count: number }> = [
    { id: "all", label: "All Deals", count: counts.all },
    { id: "needs_action", label: "Needs Action", count: counts.needs_action },
    { id: "active", label: "Active", count: counts.active },
    { id: "draft", label: "Draft & Returned", count: counts.draft },
    { id: "finance", label: "Finance & Paid", count: counts.finance },
  ];

  return (
    <section id="deals" aria-labelledby="deals-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="deals-heading"
            className="font-display text-lg font-bold tracking-tight text-ink"
          >
            My Sponsorship Deals{" "}
            <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
              ({deals.length})
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Prioritized by unresolved revisions, returned pitches, and active deliverables.
          </p>
        </div>

        {deals.length > 0 && (
          <div
            role="group"
            aria-label="Filter sponsorship deals"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition sm:min-h-9 ${
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? "text-accent-foreground/85" : "text-ink-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {deals.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-6 text-center sm:p-8">
          <h3 className="font-display text-base font-bold text-ink">
            No sponsorship deals yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
            Browse open brand campaigns below to save a private draft pitch or submit a proposal with your frozen Media Kit snapshot.
          </p>
          <a
            href="#explore-campaigns"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition hover:bg-accent-hover"
          >
            Browse Open Campaigns
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : filteredDeals.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-6 text-center">
          <p className="text-sm font-medium text-ink">
            No deals match this filter.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink sm:min-h-9"
          >
            Show all deals
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredDeals.map(({ deal, meta }) => {
            const attentionClasses =
              meta.attentionTone === "warning"
                ? "border-warning-border bg-warning-soft text-warning"
                : meta.attentionTone === "verified"
                  ? "border-verified-border bg-verified-soft text-verified"
                  : meta.attentionTone === "accent"
                    ? "border-accent/25 bg-accent-soft text-accent"
                    : "border-border bg-surface-subtle text-ink-secondary";

            return (
              <Link
                key={deal.id}
                href={`/deals/${deal.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5 transition hover:border-accent/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs tabular-nums text-ink-muted">
                        {deal.code}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-balance text-ink transition group-hover:text-accent">
                        {deal.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {deal.campaignBrandName ?? "Brand"} ·{" "}
                        {deal.campaignTitle ?? "Campaign"}
                      </p>
                    </div>
                    <DealStatusBadge status={deal.status} />
                  </div>

                  {meta.attentionLabel && (
                    <div
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${attentionClasses}`}
                    >
                      {meta.attentionTone === "warning" ? (
                        <AlertCircle
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0"
                        />
                      ) : (
                        <CheckCircle2
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0"
                        />
                      )}
                      <span>{meta.attentionLabel}</span>
                    </div>
                  )}

                  {deal.status === "returned" && deal.returnReason && (
                    <p className="mt-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink-secondary">
                      <span className="font-semibold text-warning">
                        Reviewer note:
                      </span>{" "}
                      {deal.returnReason}
                    </p>
                  )}

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-pretty text-ink-secondary">
                    {deal.pitchSummary ||
                      "Private draft pitch — open the Deal Room to complete and submit."}
                  </p>

                  {(meta.totalDeliverables > 0 || deal.hasMoU || deal.payout) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      {meta.totalDeliverables > 0 && (
                        <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono tabular-nums">
                          {meta.verifiedCount}/{meta.totalDeliverables} live verified
                        </span>
                      )}
                      {deal.hasMoU && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-ink-secondary">
                          <FileCheck2
                            aria-hidden="true"
                            className="h-3 w-3 text-verified"
                          />
                          MoU Issued
                        </span>
                      )}
                      {deal.payout && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-verified-border bg-verified-soft px-2 py-0.5 font-mono tabular-nums text-verified">
                          <Wallet aria-hidden="true" className="h-3 w-3" />
                          {deal.payout.status === "paid"
                            ? "Paid"
                            : deal.payout.status === "invoiced"
                              ? "Invoiced"
                              : "Payout"}{" "}
                          · {formatIDR(deal.payout.netAmount)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="font-mono text-sm font-bold tabular-nums text-ink">
                    {formatIDR(deal.agreedAmount)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                    Open Deal Room
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
