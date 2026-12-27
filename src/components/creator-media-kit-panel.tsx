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
import { formatCompactNumber, formatIDR } from "@/lib/format";
import {
  DEFAULT_RATE_CARD_KEYS,
  formatDateTime,
  formatRateCardLabel,
  mergeRateCardUpdates,
  parseRateCard,
} from "@/modules/creator/workspace";

export interface CreatorProfileData {
  id: string;
  niche: string;
  bio: string;
  youtubeChannelId: string | null;
  youtubeHandle: string | null;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
  rateCardJson: string;
  lastSyncedAt: string | null;
}

interface Props {
  creatorName: string;
  profile: CreatorProfileData | null;
}

function buildRateCardFormState(
  profile: CreatorProfileData | null
): Record<string, string> {
  const parsed = parseRateCard(profile?.rateCardJson);
  const result: Record<string, string> = {};

  for (const key of DEFAULT_RATE_CARD_KEYS) {
    result[key] = String(
      parsed[key] ?? (key === "youtube_video" ? 15_000_000 : 5_000_000)
    );
  }
  for (const [key, value] of Object.entries(parsed)) {
    result[key] = String(value);
  }
  return result;
}

export function CreatorMediaKitPanel({ creatorName, profile }: Props) {
  const router = useRouter();
  const initialRates = parseRateCard(profile?.rateCardJson);
  const rateEntries = Object.entries(initialRates).filter(([, v]) => v > 0);

  const [editing, setEditing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [niche, setNiche] = useState(profile?.niche ?? "Tech & Lifestyle");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [youtubeHandle, setYoutubeHandle] = useState(
    profile?.youtubeHandle ?? "@creator"
  );
  const [youtubeChannelId, setYoutubeChannelId] = useState(
    profile?.youtubeChannelId ?? ""
  );
  const [subscriberCount, setSubscriberCount] = useState(
    String(profile?.subscriberCount ?? 0)
  );
  const [avgViews, setAvgViews] = useState(String(profile?.avgViews ?? 0));
  const [engagementRate, setEngagementRate] = useState(
    String(profile?.engagementRate ?? 0)
  );
  const [rateCardInputs, setRateCardInputs] = useState<Record<string, string>>(
    () => buildRateCardFormState(profile)
  );

  function resetFormFromProfile() {
    setNiche(profile?.niche ?? "Tech & Lifestyle");
    setBio(profile?.bio ?? "");
    setYoutubeHandle(profile?.youtubeHandle ?? "@creator");
    setYoutubeChannelId(profile?.youtubeChannelId ?? "");
    setSubscriberCount(String(profile?.subscriberCount ?? 0));
    setAvgViews(String(profile?.avgViews ?? 0));
    setEngagementRate(String(profile?.engagementRate ?? 0));
    setRateCardInputs(buildRateCardFormState(profile));
    setFieldErrors({});
    setError(null);
  }

  function handleToggleEditor() {
    if (editing) {
      resetFormFromProfile();
      setEditing(false);
    } else {
      resetFormFromProfile();
      setEditing(true);
    }
  }

  async function handleSyncYouTube() {
    setSyncing(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/media-kit/sync-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          youtubeHandle: youtubeHandle || undefined,
          youtubeChannelId: youtubeChannelId || undefined,
        }),
      });
      const data = (await res.json()) as {
        profile?: CreatorProfileData;
        source?: "youtube_api" | "mock_fallback";
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to sync YouTube stats.");
        return;
      }
      if (data.profile) {
        setSubscriberCount(String(data.profile.subscriberCount));
        setAvgViews(String(data.profile.avgViews));
        setEngagementRate(String(data.profile.engagementRate));
        setYoutubeHandle(data.profile.youtubeHandle ?? youtubeHandle);
        setYoutubeChannelId(data.profile.youtubeChannelId ?? youtubeChannelId);
      }
      setFeedback(
        data.source === "youtube_api"
          ? "Synced live metrics from YouTube Data API v3."
          : "Synced demo metrics (live YouTube API is unavailable in demo mode)."
      );
      router.refresh();
    } catch {
      setError("Network error while syncing YouTube stats.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    setFieldErrors({});

    const parsedNumericRates: Record<string, number> = {};
    for (const [key, raw] of Object.entries(rateCardInputs)) {
      const trimmed = raw.trim();
      if (trimmed === "") {
        parsedNumericRates[key] = initialRates[key] ?? 0;
      } else {
        const numeric = Number(trimmed);
        parsedNumericRates[key] =
          Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
      }
    }

    const mergedRateCard = mergeRateCardUpdates(
      initialRates,
      parsedNumericRates
    );

    const parsedSubscribers =
      subscriberCount.trim() === ""
        ? profile?.subscriberCount ?? 0
        : Number(subscriberCount);
    const parsedAvgViews =
      avgViews.trim() === "" ? profile?.avgViews ?? 0 : Number(avgViews);
    const parsedER =
      engagementRate.trim() === ""
        ? profile?.engagementRate ?? 0
        : Number(engagementRate);

    try {
      const res = await fetch("/api/media-kit", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche,
          bio,
          youtubeHandle,
          youtubeChannelId,
          subscriberCount: parsedSubscribers,
          avgViews: parsedAvgViews,
          engagementRate: parsedER,
          rateCard: mergedRateCard,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        if (data.details) {
          const nextFieldErrors: Record<string, string> = {};
          for (const [field, messages] of Object.entries(data.details)) {
            if (messages && messages.length > 0) {
              nextFieldErrors[field] = messages[0];
            }
          }
          setFieldErrors(nextFieldErrors);
          const firstDetail = Object.values(nextFieldErrors)[0];
          setError(firstDetail ?? data.error ?? "Failed to update Media Kit.");
        } else {
          setError(data.error ?? "Failed to update Media Kit.");
        }
        return;
      }
      setEditing(false);
      setFeedback("Media Kit updated successfully.");
      router.refresh();
    } catch {
      setError("Network error while saving Media Kit.");
    } finally {
      setSaving(false);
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
                disabled={syncing}
                onClick={() => void handleSyncYouTube()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${syncing ? "motion-safe:animate-spin" : ""}`}
                />
                {syncing ? "Syncing..." : "Sync YouTube Stats"}
              </button>
              <button
                type="button"
                aria-expanded={editing}
                aria-controls="media-kit-editor"
                onClick={handleToggleEditor}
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

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-verified-border bg-verified-soft px-4 py-2.5 text-xs font-medium text-verified"
        >
          {feedback}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger-border bg-danger-soft px-4 py-2.5 text-xs font-medium text-danger"
        >
          {error}
        </div>
      )}

      {editing && (
        <form
          id="media-kit-editor"
          onSubmit={(e) => void handleSave(e)}
          noValidate
          className="space-y-6 rounded-2xl border border-border bg-surface-elevated p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                Edit Media Kit
              </h3>
              <p className="text-xs text-ink-muted">
                Updated stats and rates appear on future immutable pitch snapshots.
              </p>
            </div>
          </div>

          {/* Group 1: Identity & Bio */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Creator Identity
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="mk-niche"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Niche
                </label>
                <input
                  id="mk-niche"
                  required
                  minLength={2}
                  maxLength={100}
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.niche)}
                  aria-describedby={
                    fieldErrors.niche ? "mk-niche-error" : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.niche && (
                  <p id="mk-niche-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.niche}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mk-youtube-handle"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  YouTube Handle
                </label>
                <input
                  id="mk-youtube-handle"
                  maxLength={100}
                  placeholder="@yourchannel"
                  value={youtubeHandle}
                  onChange={(e) => setYoutubeHandle(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.youtubeHandle)}
                  aria-describedby={
                    fieldErrors.youtubeHandle ? "mk-handle-error" : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.youtubeHandle && (
                  <p id="mk-handle-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.youtubeHandle}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="mk-bio"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Creator Bio
                </label>
                <textarea
                  id="mk-bio"
                  rows={2}
                  maxLength={1000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.bio)}
                  aria-describedby={fieldErrors.bio ? "mk-bio-error" : undefined}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent"
                />
                {fieldErrors.bio && (
                  <p id="mk-bio-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.bio}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* Group 2: YouTube Channel & Metrics */}
          <fieldset className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                YouTube Channel &amp; Metrics
              </legend>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSyncYouTube()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink disabled:opacity-50"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${syncing ? "motion-safe:animate-spin" : ""}`}
                />
                {syncing ? "Syncing..." : "Sync from YouTube"}
              </button>
            </div>

            <div>
              <label
                htmlFor="mk-channel-id"
                className="block text-xs font-medium text-ink-secondary"
              >
                YouTube Channel ID (optional)
              </label>
              <input
                id="mk-channel-id"
                maxLength={100}
                placeholder="UC..."
                value={youtubeChannelId}
                onChange={(e) => setYoutubeChannelId(e.target.value)}
                aria-invalid={Boolean(fieldErrors.youtubeChannelId)}
                aria-describedby={
                  fieldErrors.youtubeChannelId
                    ? "mk-channel-id-hint mk-channel-id-error"
                    : "mk-channel-id-hint"
                }
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm text-ink focus:border-accent sm:min-h-10"
              />
              <p id="mk-channel-id-hint" className="mt-1 text-xs text-ink-muted">
                Find this in YouTube Studio → Settings → Channel → Advanced settings.
              </p>
              {fieldErrors.youtubeChannelId && (
                <p id="mk-channel-id-error" className="mt-1 text-xs text-danger">
                  {fieldErrors.youtubeChannelId}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="mk-subscribers"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Subscribers
                </label>
                <input
                  id="mk-subscribers"
                  type="number"
                  min={0}
                  max={500000000}
                  value={subscriberCount}
                  onChange={(e) => setSubscriberCount(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.subscriberCount)}
                  aria-describedby={
                    fieldErrors.subscriberCount
                      ? "mk-subscribers-error"
                      : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.subscriberCount && (
                  <p id="mk-subscribers-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.subscriberCount}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mk-avg-views"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Avg Views
                </label>
                <input
                  id="mk-avg-views"
                  type="number"
                  min={0}
                  max={500000000}
                  value={avgViews}
                  onChange={(e) => setAvgViews(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.avgViews)}
                  aria-describedby={
                    fieldErrors.avgViews ? "mk-avg-views-error" : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.avgViews && (
                  <p id="mk-avg-views-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.avgViews}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mk-engagement-rate"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Engagement Rate (%)
                </label>
                <input
                  id="mk-engagement-rate"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={engagementRate}
                  onChange={(e) => setEngagementRate(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.engagementRate)}
                  aria-describedby={
                    fieldErrors.engagementRate ? "mk-er-error" : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.engagementRate && (
                  <p id="mk-er-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.engagementRate}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* Group 3: Rate Card (preserves all existing keys) */}
          <fieldset className="space-y-3 border-t border-border pt-4">
            <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Rate Card (IDR)
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Object.entries(rateCardInputs).map(([key, value]) => {
                const inputId = `mk-rate-${key}`;
                const numericPreview = Number(value);
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={inputId}
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        {formatRateCardLabel(key)} (IDR)
                      </label>
                      {Number.isFinite(numericPreview) && numericPreview > 0 && (
                        <span className="font-mono text-xs tabular-nums text-ink-muted">
                          {formatIDR(numericPreview)}
                        </span>
                      )}
                    </div>
                    <input
                      id={inputId}
                      type="number"
                      min={0}
                      step={250000}
                      value={value}
                      onChange={(e) =>
                        setRateCardInputs((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-accent sm:min-h-10"
                    />
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleToggleEditor}
              className="min-h-11 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink sm:min-h-10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10"
            >
              {saving ? "Saving..." : "Save Media Kit"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
