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

function parseRateCard(json: string): Record<string, number> {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v)) {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function CreatorMediaKitPanel({ creatorName, profile }: Props) {
  const router = useRouter();
  const initialRates = parseRateCard(profile?.rateCardJson ?? "{}");

  const [editing, setEditing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
  const [youtubeRate, setYoutubeRate] = useState(
    String(initialRates.youtube_video ?? 15000000)
  );
  const [reelsRate, setReelsRate] = useState(
    String(initialRates.reels ?? 5000000)
  );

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
        setError(data.error ?? "Failed to sync YouTube stats");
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
          : "Synced metrics using deterministic demo fallback (YOUTUBE_API_KEY not set)."
      );
      router.refresh();
    } catch {
      setError("Network error while syncing YouTube stats");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/media-kit", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche,
          bio,
          youtubeHandle,
          youtubeChannelId,
          subscriberCount: Number(subscriberCount),
          avgViews: Number(avgViews),
          engagementRate: Number(engagementRate),
          rateCard: {
            youtube_video: Number(youtubeRate) || 0,
            reels: Number(reelsRate) || 0,
          },
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update Media Kit");
        return;
      }
      setEditing(false);
      setFeedback("Media Kit updated successfully.");
      router.refresh();
    } catch {
      setError("Network error while saving Media Kit");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <PlayCircle className="h-3.5 w-3.5" />
              {profile?.youtubeHandle ?? "@creator"} · {profile?.niche ?? "Creator"}
            </span>
            <h2 className="text-xl font-bold">{creatorName} — Media Kit</h2>
            <p className="max-w-2xl text-sm text-indigo-100">
              {profile?.bio || "Complete your Media Kit so brands can review your audience metrics."}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={syncing}
                onClick={handleSyncYouTube}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Syncing..." : "Sync YouTube Stats"}
              </button>
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                {editing ? (
                  <>
                    <X className="h-3.5 w-3.5" />
                    Close Editor
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Media Kit
                  </>
                )}
              </button>
              {profile?.lastSyncedAt && (
                <span className="text-[11px] text-indigo-100">
                  Last synced: {profile.lastSyncedAt.slice(0, 10)}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-white/15 px-4 py-3 text-center">
                <Users className="mx-auto h-4 w-4 text-indigo-200" />
                <p className="mt-1 text-lg font-bold">
                  {formatCompactNumber(profile?.subscriberCount ?? 0)}
                </p>
                <p className="text-[11px] text-indigo-100">Subscribers</p>
              </div>
              <div className="rounded-xl bg-white/15 px-4 py-3 text-center">
                <TrendingUp className="mx-auto h-4 w-4 text-indigo-200" />
                <p className="mt-1 text-lg font-bold">
                  {formatCompactNumber(profile?.avgViews ?? 0)}
                </p>
                <p className="text-[11px] text-indigo-100">Avg Views</p>
              </div>
              <div className="rounded-xl bg-white/15 px-4 py-3 text-center">
                <Sparkles className="mx-auto h-4 w-4 text-indigo-200" />
                <p className="mt-1 text-lg font-bold">
                  {profile?.engagementRate ?? 0}%
                </p>
                <p className="text-[11px] text-indigo-100">Engagement</p>
              </div>
            </div>
            {Object.keys(initialRates).length > 0 && (
              <div className="flex flex-wrap justify-end gap-2 text-[11px] text-indigo-100">
                {initialRates.youtube_video ? (
                  <span className="rounded-lg bg-white/10 px-2.5 py-1">
                    YouTube: {formatIDR(initialRates.youtube_video)}
                  </span>
                ) : null}
                {initialRates.reels ? (
                  <span className="rounded-lg bg-white/10 px-2.5 py-1">
                    Reels: {formatIDR(initialRates.reels)}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 className="text-sm font-bold text-slate-900">Edit Media Kit</h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Niche
              </label>
              <input
                required
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                YouTube Handle
              </label>
              <input
                placeholder="@yourchannel"
                value={youtubeHandle}
                onChange={(e) => setYoutubeHandle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Creator Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                YouTube Channel ID (optional)
              </label>
              <input
                placeholder="UC..."
                value={youtubeChannelId}
                onChange={(e) => setYoutubeChannelId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Subscribers
                </label>
                <input
                  type="number"
                  min={0}
                  value={subscriberCount}
                  onChange={(e) => setSubscriberCount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Avg Views
                </label>
                <input
                  type="number"
                  min={0}
                  value={avgViews}
                  onChange={(e) => setAvgViews(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  ER (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={engagementRate}
                  onChange={(e) => setEngagementRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Rate Card — YouTube Video (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={500000}
                value={youtubeRate}
                onChange={(e) => setYoutubeRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Rate Card — Reels / Short (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={250000}
                value={reelsRate}
                onChange={(e) => setReelsRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Media Kit"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
