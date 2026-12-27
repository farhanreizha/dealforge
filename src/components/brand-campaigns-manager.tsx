"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Pencil, Plus, X } from "lucide-react";
import { formatIDR } from "@/lib/format";
import type { CampaignStatus } from "@/server/db/schema";

export interface CampaignItem {
  id: string;
  brandName: string;
  title: string;
  category: string;
  brief: string;
  totalBudget: number;
  spentBudget: number;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
}

interface Props {
  campaigns: CampaignItem[];
  defaultBrandName: string;
}

interface CampaignFormState {
  brandName: string;
  title: string;
  category: string;
  brief: string;
  totalBudget: string;
  startDate: string;
  endDate: string;
}

function getDefaultForm(brandName: string): CampaignFormState {
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return {
    brandName,
    title: "",
    category: "Tech & Productivity",
    brief: "",
    totalBudget: "50000000",
    startDate: today,
    endDate: nextMonth,
  };
}

export function BrandCampaignsManager({ campaigns, defaultBrandName }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignFormState>(() =>
    getDefaultForm(defaultBrandName)
  );
  const [saving, setSaving] = useState(false);
  const [statusLoadingId, setStatusLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm(getDefaultForm(defaultBrandName));
    setError(null);
    setModalOpen(true);
  }

  function openEdit(cmp: CampaignItem) {
    setEditingId(cmp.id);
    setForm({
      brandName: cmp.brandName,
      title: cmp.title,
      category: cmp.category,
      brief: cmp.brief,
      totalBudget: String(cmp.totalBudget),
      startDate: cmp.startDate,
      endDate: cmp.endDate,
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = editingId ? `/api/campaigns/${editingId}` : "/api/campaigns";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: form.brandName,
          title: form.title,
          category: form.category,
          brief: form.brief,
          totalBudget: Number(form.totalBudget),
          startDate: form.startDate,
          endDate: form.endDate,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save campaign");
        return;
      }

      setModalOpen(false);
      router.refresh();
    } catch {
      setError("Network error while saving campaign");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(cmp: CampaignItem) {
    setStatusLoadingId(cmp.id);
    setError(null);
    const nextStatus: CampaignStatus = cmp.status === "open" ? "closed" : "open";
    try {
      const res = await fetch(`/api/campaigns/${cmp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setStatusLoadingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Active & Past Campaigns ({campaigns.length})
          </h2>
          <p className="text-xs text-slate-500">
            Create, edit, or close sponsorship campaigns for creators to pitch.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {campaigns.map((cmp) => {
          const pct = Math.min(
            100,
            Math.round((cmp.spentBudget / Math.max(1, cmp.totalBudget)) * 100)
          );
          const isOpen = cmp.status === "open";
          return (
            <div
              key={cmp.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    <Briefcase className="h-3.5 w-3.5" />
                    {cmp.brandName} · {cmp.category}
                  </span>
                  <h3 className="mt-1 font-bold text-slate-900">{cmp.title}</h3>
                </div>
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

              <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                {cmp.brief}
              </p>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Budget Utilized ({pct}%)</span>
                  <span className="font-semibold text-slate-900">
                    {formatIDR(cmp.spentBudget)} / {formatIDR(cmp.totalBudget)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">
                  Period: {cmp.startDate} — {cmp.endDate}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(cmp)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={statusLoadingId === cmp.id}
                    onClick={() => handleToggleStatus(cmp)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                      isOpen
                        ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {statusLoadingId === cmp.id
                      ? "Updating..."
                      : isOpen
                        ? "Close"
                        : "Reopen"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Campaign" : "Create New Campaign"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Brand Name
                  </label>
                  <input
                    required
                    value={form.brandName}
                    onChange={(e) =>
                      setForm({ ...form, brandName: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Campaign Title
                </label>
                <input
                  required
                  placeholder="e.g., Q3 Smart Watch Launch Sponsorship"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Campaign Brief & Deliverables Scope
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe campaign goals, key talking points, and expected deliverables..."
                  value={form.brief}
                  onChange={(e) => setForm({ ...form, brief: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Total Budget (IDR)
                  </label>
                  <input
                    required
                    type="number"
                    min={1000000}
                    step={500000}
                    value={form.totalBudget}
                    onChange={(e) =>
                      setForm({ ...form, totalBudget: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Start Date
                  </label>
                  <input
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    End Date
                  </label>
                  <input
                    required
                    type="date"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Publish Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
