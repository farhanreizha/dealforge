"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Send, X } from "lucide-react";
import { formatCompactNumber, formatIDR } from "@/lib/format";
import type { CampaignStatus } from "@/server/db/schema";

export interface ExploreCampaignItem {
  id: string;
  brandName: string;
  title: string;
  category: string;
  brief: string;
  totalBudget: number;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
}

interface MediaKitPreview {
  youtubeHandle: string | null;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
}

interface Props {
  campaigns: ExploreCampaignItem[];
  mediaKit: MediaKitPreview | null;
}

export function CreatorExploreCampaigns({ campaigns, mediaKit }: Props) {
  const router = useRouter();
  const [selectedCampaign, setSelectedCampaign] =
    useState<ExploreCampaignItem | null>(null);
  const [title, setTitle] = useState("");
  const [pitchSummary, setPitchSummary] = useState("");
  const [agreedAmount, setAgreedAmount] = useState("15000000");
  const [submitting, setSubmitting] = useState<"draft" | "submitted" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  function openPitchModal(cmp: ExploreCampaignItem) {
    setSelectedCampaign(cmp);
    setTitle(`${cmp.brandName} — Sponsored Video Integration`);
    setPitchSummary("");
    setAgreedAmount("15000000");
    setError(null);
  }

  async function handleSubmit(mode: "draft" | "submitted") {
    if (!selectedCampaign) return;
    setSubmitting(mode);
    setError(null);

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          campaignId: selectedCampaign.id,
          title,
          pitchSummary,
          agreedAmount: Number(agreedAmount) || 0,
        }),
      });

      const data = (await res.json()) as {
        deal?: { id: string };
        error?: string;
        details?: Record<string, string[]>;
      };

      if (!res.ok) {
        const firstDetail = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(firstDetail ?? data.error ?? "Failed to submit pitch");
        return;
      }

      setSelectedCampaign(null);
      if (data.deal?.id) {
        router.push(`/deals/${data.deal.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while submitting pitch");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">
          Explore Brand Campaigns ({campaigns.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {campaigns.map((cmp) => {
          const isOpen = cmp.status === "open";
          return (
            <div
              key={cmp.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                    {cmp.brandName} · {cmp.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      isOpen
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {cmp.status}
                  </span>
                </div>
                <h3 className="mt-1.5 font-semibold text-slate-900">
                  {cmp.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {cmp.brief}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="text-xs text-slate-500">
                  <span>
                    {cmp.startDate} to {cmp.endDate}
                  </span>
                  <span className="ml-2 font-semibold text-slate-800">
                    Budget: {formatIDR(cmp.totalBudget)}
                  </span>
                </div>
                {isOpen && (
                  <button
                    type="button"
                    onClick={() => openPitchModal(cmp)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Pitch
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-indigo-600">
                  {selectedCampaign.brandName}
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  Pitch for: {selectedCampaign.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaign(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mediaKit && (
              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-900">
                <p className="font-semibold">
                  Immutable Media Kit Snapshot (attached on Submit):
                </p>
                <p className="mt-1 text-indigo-700">
                  {mediaKit.youtubeHandle ?? "@creator"} ·{" "}
                  {formatCompactNumber(mediaKit.subscriberCount)} subs ·{" "}
                  {formatCompactNumber(mediaKit.avgViews)} avg views ·{" "}
                  {mediaKit.engagementRate}% ER
                </p>
              </div>
            )}

            {error && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Pitch Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Content Concept & Pitch Summary (min 20 chars to submit)
                </label>
                <textarea
                  rows={4}
                  placeholder="Outline your video angle, integration placement, expected deliverables, and timeline..."
                  value={pitchSummary}
                  onChange={(e) => setPitchSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Proposed Deal Value (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500000}
                  value={agreedAmount}
                  onChange={(e) => setAgreedAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => handleSubmit("draft")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {submitting === "draft" ? "Saving..." : "Save as Draft"}
                </button>
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => handleSubmit("submitted")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting === "submitted" ? "Submitting..." : "Submit Pitch"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
