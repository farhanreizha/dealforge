"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Pencil, Plus } from "lucide-react";
import {
  AlertBanner,
  Button,
  CampaignStatusBadge,
  EmptyState,
  FormField,
  Input,
  ModalDialog,
  SectionHeader,
  Textarea,
} from "@/components/ui";
import {
  useCampaignsQuery,
  useSaveCampaignMutation,
  useUpdateCampaignStatusMutation,
} from "@/hooks/use-campaign-queries";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import { formatIDR, formatShortDate } from "@/lib/format";
import { buildCampaignBudgetData } from "@/modules/analytics/metrics";
import type { CampaignRecord } from "@/modules/workspace";
import type { CampaignStatus } from "@/server/db/schema";

interface Props {
  campaigns: CampaignRecord[];
  defaultBrandName: string;
  currentUserId?: string;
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

export function BrandCampaignsManager({
  campaigns: initialCampaigns,
  defaultBrandName,
  currentUserId,
}: Props) {
  const router = useRouter();
  const { data: campaigns = initialCampaigns } =
    useCampaignsQuery(initialCampaigns);
  const saveMutation = useSaveCampaignMutation();
  const statusMutation = useUpdateCampaignStatusMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignFormState>(() =>
    getDefaultForm(defaultBrandName)
  );
  const [pageError, setPageError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const budgetById = new Map(
    buildCampaignBudgetData(campaigns).map((point) => [point.id, point])
  );

  function openCreate() {
    setEditingId(null);
    setForm(getDefaultForm(defaultBrandName));
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEdit(cmp: CampaignRecord) {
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
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    try {
      await saveMutation.mutateAsync({
        campaignId: editingId,
        brandName: form.brandName,
        title: form.title,
        category: form.category,
        brief: form.brief,
        totalBudget: Number(form.totalBudget),
        startDate: form.startDate,
        endDate: form.endDate,
      });
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to save campaign."));
      setFieldErrors(extractFieldErrors(err));
    }
  }

  async function handleToggleStatus(cmp: CampaignRecord) {
    if (cmp.status === "archived") return;
    setPageError(null);
    const nextStatus: CampaignStatus = cmp.status === "open" ? "closed" : "open";
    try {
      await statusMutation.mutateAsync({
        campaignId: cmp.id,
        status: nextStatus,
      });
      router.refresh();
    } catch (err) {
      setPageError(
        extractErrorMessage(err, "Failed to update campaign status.")
      );
    }
  }

  const togglingId = statusMutation.isPending
    ? statusMutation.variables?.campaignId ?? null
    : null;

  return (
    <section className="space-y-4">
      <SectionHeader
        title={`Active & Past Campaigns (${campaigns.length})`}
        subtitle="Create, edit, or close sponsorship campaigns for creators to pitch."
        action={
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            New Campaign
          </Button>
        }
      />

      {pageError && <AlertBanner tone="danger">{pageError}</AlertBanner>}

      {campaigns.length === 0 ? (
        <EmptyState
          title="No campaigns published yet"
          description="Publish your first sponsorship brief so creators can discover your campaign and submit pitches."
          action={
            <Button variant="primary" size="md" onClick={openCreate}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              Publish First Campaign
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((cmp) => {
            const budget = budgetById.get(cmp.id);
            const utilizationPct = budget?.utilizationPct ?? 0;
            const overrunAmount = budget?.overrunAmount ?? 0;
            const barWidth = Math.min(100, utilizationPct);
            const isOpen = cmp.status === "open";
            const isArchived = cmp.status === "archived";
            const isOwner = !currentUserId || cmp.brandAdminId === currentUserId;

            return (
              <article
                key={cmp.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                        <Briefcase aria-hidden="true" className="h-3.5 w-3.5" />
                        {cmp.brandName} · {cmp.category}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-ink">
                        {cmp.title}
                      </h3>
                    </div>
                    <CampaignStatusBadge status={cmp.status} />
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                    {cmp.brief}
                  </p>

                  <div className="mt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-secondary">
                      <span>
                        Budget Utilized (
                        <span className="font-mono font-semibold tabular-nums">
                          {utilizationPct}%
                        </span>
                        )
                        {overrunAmount > 0 && (
                          <span className="ml-1.5 font-semibold text-warning">
                            · Overrun {formatIDR(overrunAmount)}
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-ink">
                        {formatIDR(cmp.spentBudget)} /{" "}
                        {formatIDR(cmp.totalBudget)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={`h-full rounded-full transition-all ${
                          overrunAmount > 0 ? "bg-warning" : "bg-accent"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <p className="text-xs text-ink-muted">
                    {formatShortDate(cmp.startDate)} –{" "}
                    {formatShortDate(cmp.endDate)}
                  </p>
                  <div className="flex items-center gap-2">
                    {isOwner ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isArchived}
                          onClick={() => openEdit(cmp)}
                        >
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {!isArchived && (
                          <Button
                            variant={isOpen ? "danger" : "verified"}
                            size="sm"
                            loading={togglingId === cmp.id}
                            loadingText="Updating..."
                            onClick={() => void handleToggleStatus(cmp)}
                          >
                            {isOpen ? "Close" : "Reopen"}
                          </Button>
                        )}
                      </>
                    ) : (
                      <span className="text-xs font-medium text-ink-muted">
                        Managed by another admin
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        disableClose={saveMutation.isPending}
        title={editingId ? "Edit Campaign" : "Create New Campaign"}
        subtitle="Configure budget, timeline, and brief details for creator pitches."
        closeLabel="Close campaign dialog"
      >
        {modalError && (
          <AlertBanner tone="danger" className="mb-4">
            {modalError}
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="campaign-brand-name"
              label="Brand Name"
              required
              error={fieldErrors.brandName}
            >
              <Input
                id="campaign-brand-name"
                required
                hasError={Boolean(fieldErrors.brandName)}
                value={form.brandName}
                onChange={(e) =>
                  setForm({ ...form, brandName: e.target.value })
                }
              />
            </FormField>

            <FormField
              id="campaign-category"
              label="Category"
              required
              error={fieldErrors.category}
            >
              <Input
                id="campaign-category"
                required
                hasError={Boolean(fieldErrors.category)}
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField
            id="campaign-title"
            label="Campaign Title"
            required
            error={fieldErrors.title}
          >
            <Input
              id="campaign-title"
              required
              hasError={Boolean(fieldErrors.title)}
              placeholder="e.g., Q3 Smart Watch Launch Sponsorship"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>

          <FormField
            id="campaign-brief"
            label="Campaign Brief & Deliverables Scope"
            required
            error={fieldErrors.brief}
          >
            <Textarea
              id="campaign-brief"
              required
              rows={3}
              hasError={Boolean(fieldErrors.brief)}
              placeholder="Describe campaign goals, key talking points, and expected deliverables..."
              value={form.brief}
              onChange={(e) => setForm({ ...form, brief: e.target.value })}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField
              id="campaign-total-budget"
              label="Total Budget (IDR)"
              required
              error={fieldErrors.totalBudget}
            >
              <Input
                id="campaign-total-budget"
                required
                type="number"
                min={1_000_000}
                step={500_000}
                hasError={Boolean(fieldErrors.totalBudget)}
                value={form.totalBudget}
                onChange={(e) =>
                  setForm({ ...form, totalBudget: e.target.value })
                }
              />
            </FormField>

            <FormField
              id="campaign-start-date"
              label="Start Date"
              required
              error={fieldErrors.startDate}
            >
              <Input
                id="campaign-start-date"
                required
                type="date"
                hasError={Boolean(fieldErrors.startDate)}
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
              />
            </FormField>

            <FormField
              id="campaign-end-date"
              label="End Date"
              required
              error={fieldErrors.endDate}
            >
              <Input
                id="campaign-end-date"
                required
                type="date"
                hasError={Boolean(fieldErrors.endDate)}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              variant="secondary"
              disabled={saveMutation.isPending}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={saveMutation.isPending}
              loadingText="Saving..."
            >
              {editingId ? "Save Changes" : "Publish Campaign"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
}
