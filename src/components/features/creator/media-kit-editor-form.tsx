"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  AlertBanner,
  Button,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";
import {
  useSaveMediaKitMutation,
  useSyncYouTubeMutation,
  type CreatorProfilePayload,
} from "@/hooks/use-media-kit-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import { formatIDR } from "@/lib/format";
import {
  DEFAULT_RATE_CARD_KEYS,
  formatRateCardLabel,
  mergeRateCardUpdates,
  parseRateCard,
} from "@/modules/creator/workspace";

interface MediaKitEditorFormProps {
  profile: CreatorProfilePayload | null;
  onSaved: (message: string) => void;
  onSynced: (message: string) => void;
  onCancel: () => void;
}

function buildRateCardFormState(
  profile: CreatorProfilePayload | null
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

export function MediaKitEditorForm({
  profile,
  onSaved,
  onSynced,
  onCancel,
}: MediaKitEditorFormProps) {
  const saveMutation = useSaveMediaKitMutation();
  const syncMutation = useSyncYouTubeMutation();
  const initialRates = parseRateCard(profile?.rateCardJson);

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
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleInlineSync() {
    setError(null);
    try {
      const data = await syncMutation.mutateAsync({
        youtubeHandle: youtubeHandle || undefined,
        youtubeChannelId: youtubeChannelId || undefined,
      });
      if (data.profile) {
        setSubscriberCount(String(data.profile.subscriberCount));
        setAvgViews(String(data.profile.avgViews));
        setEngagementRate(String(data.profile.engagementRate));
        setYoutubeHandle(data.profile.youtubeHandle ?? youtubeHandle);
        setYoutubeChannelId(data.profile.youtubeChannelId ?? youtubeChannelId);
      }
      onSynced(
        data.source === "youtube_api"
          ? "Synced live metrics from YouTube Data API v3."
          : "Synced demo metrics (live YouTube API is unavailable in demo mode)."
      );
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to sync YouTube stats."));
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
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
        ? (profile?.subscriberCount ?? 0)
        : Number(subscriberCount);
    const parsedAvgViews =
      avgViews.trim() === "" ? (profile?.avgViews ?? 0) : Number(avgViews);
    const parsedER =
      engagementRate.trim() === ""
        ? (profile?.engagementRate ?? 0)
        : Number(engagementRate);

    try {
      await saveMutation.mutateAsync({
        niche,
        bio,
        youtubeHandle,
        youtubeChannelId,
        subscriberCount: parsedSubscribers,
        avgViews: parsedAvgViews,
        engagementRate: parsedER,
        rateCard: mergedRateCard,
      });
      onSaved("Media Kit updated successfully.");
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setError(extractErrorMessage(err, "Failed to update Media Kit."));
    }
  }

  return (
    <form
      id="media-kit-editor"
      onSubmit={(e) => void handleSave(e)}
      noValidate
      className="space-y-6 rounded-2xl border border-border bg-surface-elevated p-5 sm:p-6"
    >
      <div className="border-b border-border pb-3">
        <h3 className="font-display text-base font-bold text-ink">
          Edit Media Kit
        </h3>
        <p className="text-xs text-ink-muted">
          Updated stats and rates appear on future immutable pitch snapshots.
        </p>
      </div>

      {error && <AlertBanner tone="danger">{error}</AlertBanner>}

      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Creator Identity
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField
            id="mk-niche"
            label="Niche"
            required
            error={fieldErrors.niche}
          >
            <Input
              id="mk-niche"
              required
              minLength={2}
              maxLength={100}
              hasError={Boolean(fieldErrors.niche)}
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
            />
          </FormField>

          <FormField
            id="mk-youtube-handle"
            label="YouTube Handle"
            error={fieldErrors.youtubeHandle}
          >
            <Input
              id="mk-youtube-handle"
              maxLength={100}
              placeholder="@yourchannel"
              hasError={Boolean(fieldErrors.youtubeHandle)}
              value={youtubeHandle}
              onChange={(e) => setYoutubeHandle(e.target.value)}
            />
          </FormField>

          <FormField
            id="mk-bio"
            label="Creator Bio"
            error={fieldErrors.bio}
            className="sm:col-span-2"
          >
            <Textarea
              id="mk-bio"
              rows={2}
              maxLength={1000}
              hasError={Boolean(fieldErrors.bio)}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            YouTube Channel &amp; Metrics
          </legend>
          <Button
            variant="secondary"
            size="sm"
            loading={syncMutation.isPending}
            loadingText="Syncing..."
            onClick={() => void handleInlineSync()}
          >
            <RefreshCw
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${syncMutation.isPending ? "motion-safe:animate-spin" : ""}`}
            />
            Sync from YouTube
          </Button>
        </div>

        <FormField
          id="mk-channel-id"
          label="YouTube Channel ID (optional)"
          hint="Find this in YouTube Studio → Settings → Channel → Advanced settings."
          error={fieldErrors.youtubeChannelId}
        >
          <Input
            id="mk-channel-id"
            maxLength={100}
            placeholder="UC..."
            hasError={Boolean(fieldErrors.youtubeChannelId)}
            value={youtubeChannelId}
            onChange={(e) => setYoutubeChannelId(e.target.value)}
            className="font-mono"
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField
            id="mk-subscribers"
            label="Subscribers"
            error={fieldErrors.subscriberCount}
          >
            <Input
              id="mk-subscribers"
              type="number"
              min={0}
              max={500_000_000}
              hasError={Boolean(fieldErrors.subscriberCount)}
              value={subscriberCount}
              onChange={(e) => setSubscriberCount(e.target.value)}
              className="font-mono tabular-nums"
            />
          </FormField>

          <FormField
            id="mk-avg-views"
            label="Avg Views"
            error={fieldErrors.avgViews}
          >
            <Input
              id="mk-avg-views"
              type="number"
              min={0}
              max={500_000_000}
              hasError={Boolean(fieldErrors.avgViews)}
              value={avgViews}
              onChange={(e) => setAvgViews(e.target.value)}
              className="font-mono tabular-nums"
            />
          </FormField>

          <FormField
            id="mk-engagement-rate"
            label="Engagement Rate (%)"
            error={fieldErrors.engagementRate}
          >
            <Input
              id="mk-engagement-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              hasError={Boolean(fieldErrors.engagementRate)}
              value={engagementRate}
              onChange={(e) => setEngagementRate(e.target.value)}
              className="font-mono tabular-nums"
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Rate Card (IDR)
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.entries(rateCardInputs).map(([key, value]) => {
            const inputId = `mk-rate-${key}`;
            const numericPreview = Number(value);
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={inputId}
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    {formatRateCardLabel(key)} (IDR)
                  </label>
                  {Number.isFinite(numericPreview) && numericPreview > 0 && (
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
                      {formatIDR(numericPreview)}
                    </span>
                  )}
                </div>
                <Input
                  id={inputId}
                  type="number"
                  min={0}
                  step={250_000}
                  value={value}
                  onChange={(e) =>
                    setRateCardInputs((prev) => ({
                      ...prev,
                      [key]: e.target.value,
                    }))
                  }
                  className="font-mono tabular-nums"
                />
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button
          variant="secondary"
          disabled={saveMutation.isPending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={saveMutation.isPending}
          loadingText="Saving..."
        >
          Save Media Kit
        </Button>
      </div>
    </form>
  );
}
