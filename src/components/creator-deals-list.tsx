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
import {
  Badge,
  Button,
  buttonVariants,
  DealStatusBadge,
  EmptyState,
  FilterPill,
  SectionHeader,
  SurfaceCard,
  type BadgeTone,
} from "@/components/ui";
import { formatIDR } from "@/lib/format";
import { getDealAttentionMeta } from "@/modules/creator/workspace";
import type { CreatorDealCardItem } from "@/modules/workspace/view-models";

export type { CreatorDealCardItem };

type DealFilter = "all" | "needs_action" | "active" | "draft" | "finance";

interface Props {
  deals: CreatorDealCardItem[];
}

export function CreatorDealsList({ deals }: Props) {
  const [filter, setFilter] = useState<DealFilter>("all");

  const enrichedDeals = useMemo(() => {
    return deals.map((deal) => ({
      deal,
      meta: getDealAttentionMeta(deal),
    }));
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
    <section id="deals" aria-label="My Sponsorship Deals" className="space-y-4">
      <SectionHeader
        title={
          <>
            My Sponsorship Deals{" "}
            <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
              ({deals.length})
            </span>
          </>
        }
        subtitle="Prioritized by unresolved revisions, returned pitches, and active deliverables."
        action={
          deals.length > 0 ? (
            <div
              role="group"
              aria-label="Filter sponsorship deals"
              className="flex flex-wrap items-center gap-1.5"
            >
              {filterTabs.map((tab) => (
                <FilterPill
                  key={tab.id}
                  active={filter === tab.id}
                  count={tab.count}
                  onClick={() => setFilter(tab.id)}
                >
                  {tab.label}
                </FilterPill>
              ))}
            </div>
          ) : undefined
        }
      />

      {deals.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            className="border-t-0 py-4"
            title="No sponsorship deals yet"
            description="Browse open brand campaigns below to save a private draft pitch or submit a proposal with your frozen Media Kit snapshot."
            action={
              <a
                href="#explore-campaigns"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Browse Open Campaigns
                <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            }
          />
        </SurfaceCard>
      ) : filteredDeals.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            className="border-t-0 py-4"
            title="No deals match this filter."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setFilter("all")}
              >
                Show all deals
              </Button>
            }
          />
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredDeals.map(({ deal, meta }) => {
            const attentionTone: BadgeTone =
              meta.attentionTone === "warning"
                ? "warning"
                : meta.attentionTone === "verified"
                  ? "verified"
                  : meta.attentionTone === "accent"
                    ? "accent"
                    : "neutral";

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
                    <div className="mt-3">
                      <Badge
                        tone={attentionTone}
                        size="sm"
                        className="rounded-lg px-2.5 py-1 text-xs font-medium"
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
                      </Badge>
                    </div>
                  )}

                  {deal.status === "returned" && deal.returnReason && (
                    <p className="mt-2.5 rounded-lg bg-warning-soft/75 px-3 py-2 text-xs text-ink-secondary">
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
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {meta.totalDeliverables > 0 && (
                        <Badge tone="neutral" size="sm" mono>
                          {meta.verifiedCount}/{meta.totalDeliverables} live
                          verified
                        </Badge>
                      )}
                      {deal.hasMoU && (
                        <Badge tone="neutral" size="sm">
                          <FileCheck2
                            aria-hidden="true"
                            className="h-3 w-3 text-verified"
                          />
                          MoU Issued
                        </Badge>
                      )}
                      {deal.payout && (
                        <Badge tone="verified" size="sm" mono>
                          <Wallet aria-hidden="true" className="h-3 w-3" />
                          {deal.payout.status === "paid"
                            ? "Paid"
                            : deal.payout.status === "invoiced"
                              ? "Invoiced"
                              : "Payout"}{" "}
                          · {formatIDR(deal.payout.netAmount)}
                        </Badge>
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
