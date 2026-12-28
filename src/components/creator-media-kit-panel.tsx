"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Pencil,
  PlayCircle,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { MediaKitEditorForm } from "@/components/features/creator/media-kit-editor-form";
import { AlertBanner } from "@/components/ui";
import {
  useSyncYouTubeMutation,
  type CreatorProfilePayload,
} from "@/hooks/use-media-kit-mutations";
import { extractErrorMessage } from "@/lib/client-api";
import { formatCompactNumber, formatIDR } from "@/lib/format";
import {
  formatDateTime,
  formatRateCardLabel,
  parseRateCard,
} from "@/modules/creator/workspace";

export type CreatorProfileData = CreatorProfilePayload;

interface Props {
  creatorName: string;
  profile: CreatorProfileData | null;
}

export function CreatorMediaKitPanel({ creatorName, profile }: Props) {
  const router = useRouter();
  const syncMutation = useSyncYouTubeMutation();
  const initialRates = parseRateCard(profile?.rateCardJson);
  const rateEntries = Object.entries(initialRates).filter(([, v]) => v > 0);

  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleQuickSync() {
    setError(null);
    setFeedback(null);
    try {
      const data = await syncMutation.mutateAsync({
        youtubeHandle: profile?.youtubeHandle || undefined,
        youtubeChannelId: profile?.youtubeChannelId || undefined,
      });
      setFeedback(
        data.source === "youtube_api"
          ? "Synced live metrics from YouTube Data API v3."
          : "Synced demo metrics (live YouTube API is unavailable in demo mode)."
      );
      router.refresh();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to sync YouTube stats."));
    }
  }

  return (
    <section aria-labelledby="media-kit-heading" className="space-y-3">
      <div className="rounded-2xl border border-band-ink-border bg-band-ink p-5 text-band-ink-foreground sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-band-ink-border bg-band-ink-surface px-3 py-1 text-xs font-medium text-band-ink-foreground">
                <PlayCircle
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-band-ink-muted"
                />
                {profile?.youtubeHandle ?? "@creator"} ·{" "}
                {profile?.niche ?? "Creator"}
              </span>
              {profile?.lastSyncedAt && (
                <span className="font-mono text-xs tabular-nums text-band-ink-muted">
                  Synced {formatDateTime(profile.lastSyncedAt)}
                </span>
              )}
            </div>

            <h2
              id="media-kit-heading"
              className="font-display text-lg font-bold tracking-tight text-band-ink-foreground sm:text-xl"
            >
              {creatorName} — Media Kit
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-band-ink-muted">
              {profile?.bio ||
                "Complete your Media Kit so brands can review your verified audience metrics when you submit a pitch."}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={syncMutation.isPending}
                onClick={() => void handleQuickSync()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${syncMutation.isPending ? "motion-safe:animate-spin" : ""}`}
                />
                {syncMutation.isPending ? "Syncing..." : "Sync YouTube Stats"}
              </button>
              <button
                type="button"
                aria-expanded={editing}
                aria-controls="media-kit-editor"
                onClick={() => {
                  setError(null);
                  setEditing((prev) => !prev);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-band-ink-border bg-band-ink-surface px-3.5 py-2 text-xs font-semibold text-band-ink-foreground transition hover:border-band-ink-muted sm:min-h-10"
              >
                {editing ? (
                  <>
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                    Close Editor
                  </>
                ) : (
                  <>
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Edit Media Kit
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="w-full space-y-3 lg:w-auto lg:min-w-[320px] lg:border-l lg:border-band-ink-border lg:pl-6">
            <dl className="grid grid-cols-3 divide-x divide-band-ink-border border-y border-band-ink-border py-3 lg:border-y-0 lg:py-0">
              <div className="px-3 text-center first:pl-0 last:pr-0">
                <dt className="flex items-center justify-center gap-1 text-xs text-band-ink-muted">
                  <Users aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>Subscribers</span>
                </dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-band-ink-foreground sm:text-lg">
                  {formatCompactNumber(profile?.subscriberCount ?? 0)}
                </dd>
              </div>
              <div className="px-3 text-center first:pl-0 last:pr-0">
                <dt className="flex items-center justify-center gap-1 text-xs text-band-ink-muted">
                  <TrendingUp
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>Avg Views</span>
                </dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-band-ink-foreground sm:text-lg">
                  {formatCompactNumber(profile?.avgViews ?? 0)}
                </dd>
              </div>
              <div className="px-3 text-center first:pl-0 last:pr-0">
                <dt className="flex items-center justify-center gap-1 text-xs text-band-ink-muted">
                  <Sparkles
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>Engagement</span>
                </dt>
                <dd className="mt-1 font-mono text-base font-bold tabular-nums text-band-ink-foreground sm:text-lg">
                  {profile?.engagementRate ?? 0}%
                </dd>
              </div>
            </dl>

            {rateEntries.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-band-ink-border pt-2.5 text-xs text-band-ink-muted lg:justify-end">
                {rateEntries.map(([key, amount]) => (
                  <span key={key}>
                    {formatRateCardLabel(key)}:{" "}
                    <span className="font-mono font-medium tabular-nums text-band-ink-foreground">
                      {formatIDR(amount)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {feedback && <AlertBanner tone="verified">{feedback}</AlertBanner>}
      {error && <AlertBanner tone="danger">{error}</AlertBanner>}

      {editing && (
        <MediaKitEditorForm
          key={profile?.id ?? "new"}
          profile={profile}
          onSaved={(message) => {
            setEditing(false);
            setError(null);
            setFeedback(message);
            router.refresh();
          }}
          onSynced={(message) => {
            setError(null);
            setFeedback(message);
            router.refresh();
          }}
          onCancel={() => setEditing(false)}
        />
      )}
    </section>
  );
}
