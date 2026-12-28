"use client";

import { useMemo, useState } from "react";
import { Calendar, Send } from "lucide-react";
import {
  PitchCampaignModal,
  type ExploreCampaignItem,
  type MediaKitPreview,
} from "@/components/features/creator/pitch-campaign-modal";
import { Button, CampaignStatusBadge, EmptyState } from "@/components/ui";
import { formatIDR } from "@/lib/format";
import { formatShortDate } from "@/modules/creator/workspace";

export type { ExploreCampaignItem };

interface Props {
  campaigns: ExploreCampaignItem[];
  mediaKit: MediaKitPreview | null;
  rateCard: Record<string, number>;
}

export function CreatorExploreCampaigns({
  campaigns,
  mediaKit,
  rateCard,
}: Props) {
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCampaign, setSelectedCampaign] =
    useState<ExploreCampaignItem | null>(null);

  const openCount = useMemo(
    () => campaigns.filter((c) => c.status === "open").length,
    [campaigns]
  );

  const visibleCampaigns = useMemo(
    () => (openOnly ? campaigns.filter((c) => c.status === "open") : campaigns),
    [campaigns, openOnly]
  );

  return (
    <section
      id="explore-campaigns"
      aria-labelledby="explore-campaigns-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="explore-campaigns-heading"
            className="font-display text-lg font-bold tracking-tight text-ink"
          >
            Explore Brand Campaigns{" "}
            <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
              ({visibleCampaigns.length})
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Pitch open sponsorship briefs with an immutable snapshot of your
            Media Kit.
          </p>
        </div>

        {campaigns.length > 0 && (
          <button
            type="button"
            aria-pressed={openOnly}
            onClick={() => setOpenOnly((prev) => !prev)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition sm:min-h-9 ${
              openOnly
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
            }`}
          >
            Open only
            <span
              className={`font-mono text-xs tabular-nums ${
                openOnly ? "text-accent-foreground/85" : "text-ink-muted"
              }`}
            >
              {openCount}
            </span>
          </button>
        )}
      </div>

      {visibleCampaigns.length === 0 ? (
        <EmptyState
          className="rounded-2xl border-solid bg-surface-elevated"
          title={
            campaigns.length === 0
              ? "No brand campaigns available yet"
              : "No open brand campaigns right now"
          }
          description={
            campaigns.length === 0
              ? "When brands publish sponsorship briefs, they will appear here ready for your pitch."
              : "All current campaigns are closed for new pitches. Toggle off the Open only filter to view past campaigns."
          }
          action={
            openOnly && campaigns.length > 0 ? (
              <Button variant="secondary" size="sm" onClick={() => setOpenOnly(false)}>
                Show all campaigns
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleCampaigns.map((cmp) => {
            const isOpen = cmp.status === "open";
            return (
              <article
                key={cmp.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                      {cmp.brandName} · {cmp.category}
                    </span>
                    <CampaignStatusBadge status={cmp.status} />
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-balance text-ink">
                    {cmp.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-pretty text-ink-secondary">
                    {cmp.brief}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="space-y-0.5 text-xs text-ink-muted">
                    <p className="inline-flex items-center gap-1">
                      <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>
                        {formatShortDate(cmp.startDate)} –{" "}
                        {formatShortDate(cmp.endDate)}
                      </span>
                    </p>
                    <p>
                      Budget:{" "}
                      <span className="font-mono font-semibold tabular-nums text-ink">
                        {formatIDR(cmp.totalBudget)}
                      </span>
                    </p>
                  </div>

                  {isOpen ? (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => setSelectedCampaign(cmp)}
                      className="sm:min-h-10"
                    >
                      <Send aria-hidden="true" className="h-3.5 w-3.5" />
                      Submit Pitch
                    </Button>
                  ) : (
                    <span className="inline-flex min-h-10 items-center rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted">
                      Campaign Closed
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PitchCampaignModal
        campaign={selectedCampaign}
        mediaKit={mediaKit}
        rateCard={rateCard}
        onClose={() => setSelectedCampaign(null)}
      />
    </section>
  );
}
