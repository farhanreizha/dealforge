import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Download, FileCheck2, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealDeliverablesPanel } from "@/components/deal-deliverables-panel";
import { DealReviewPanel } from "@/components/deal-review-panel";
import { DealStatusBadge } from "@/components/status-badge";
import { formatCompactNumber, formatIDR, terbilangIDR } from "@/lib/format";
import { calculatePayout, getAllowedDealNextStatuses } from "@/modules/deals/state-machine";
import { canViewDeal } from "@/modules/deals/visibility";
import { requireSessionUser } from "@/server/auth/session";
import { getDealRoomById } from "@/server/services/dashboard-data";

export default async function DealRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;
  const deal = await getDealRoomById(id);

  // Draft pitches are private to their owning creator; hide them from everyone else.
  if (!deal || !canViewDeal(deal, user)) {
    notFound();
  }

  let snapshot: {
    youtubeHandle?: string;
    subscriberCount?: number;
    avgViews?: number;
    engagementRate?: number;
  } = {};
  try {
    snapshot = JSON.parse(deal.mediaKitSnapshotJson || "{}") as typeof snapshot;
  } catch {
    snapshot = {};
  }
  const payoutCalc = calculatePayout(deal.agreedAmount);
  const allowedActions = getAllowedDealNextStatuses(deal.status, user.role);

  return (
    <DashboardShell
      user={user}
      title={`${deal.code} — ${deal.title}`}
      subtitle={`${deal.campaign?.brandName ?? "Brand"} · ${deal.campaign?.title ?? ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <DealStatusBadge status={deal.status} />
            <span className="text-xs text-slate-500">
              Creator: <strong>{deal.creator?.name}</strong>
            </span>
          </div>
          <p className="text-sm text-slate-600">{deal.pitchSummary}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Agreed Deal Value</p>
          <p className="text-2xl font-bold text-slate-900">
            {formatIDR(deal.agreedAmount)}
          </p>
          <p className="text-[11px] italic text-slate-500">
            {terbilangIDR(deal.agreedAmount)}
          </p>
        </div>
      </div>

      <DealReviewPanel
        dealId={deal.id}
        status={deal.status}
        title={deal.title}
        pitchSummary={deal.pitchSummary}
        agreedAmount={deal.agreedAmount}
        returnReason={deal.returnReason}
        userRole={user.role}
        isCreatorOwner={deal.creatorId === user.id}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <DealDeliverablesPanel
            dealId={deal.id}
            dealStatus={deal.status}
            userRole={user.role}
            isCreatorOwner={deal.creatorId === user.id}
            deliverables={deal.deliverables}
          />

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Clock className="h-4 w-4 text-indigo-600" />
              Immutable Activity Timeline
            </h2>
            <ol className="mt-4 space-y-3 border-l-2 border-indigo-100 pl-4">
              {deal.activityLogs.map((log) => (
                <li key={log.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                  <p className="text-xs font-semibold text-slate-900">
                    {log.action.replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-slate-600">{log.summary}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {log.actorName} ({log.actorRole.replace("_", " ")})
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Media Kit Snapshot (Saat Pitching)
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-sm font-bold">
                  {formatCompactNumber(snapshot.subscriberCount ?? 0)}
                </p>
                <p className="text-[11px] text-slate-500">Subs</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-sm font-bold">
                  {formatCompactNumber(snapshot.avgViews ?? 0)}
                </p>
                <p className="text-[11px] text-slate-500">Avg Views</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5">
                <p className="text-sm font-bold">{snapshot.engagementRate ?? 0}%</p>
                <p className="text-[11px] text-slate-500">ER</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileCheck2 className="h-4 w-4 text-emerald-600" />
              Verifiable Documents
            </h2>
            <div className="mt-3 space-y-2">
              {deal.documents.length === 0 ? (
                <p className="text-xs text-slate-500">
                  MoU is automatically issued when Brand Admin locks the deal.
                </p>
              ) : (
                deal.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-emerald-900">
                          {doc.docType.toUpperCase()} · {doc.docNumber}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-700">
                          Hash: {doc.verifyHash}
                        </p>
                      </div>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={`/api/documents/${doc.id}/pdf`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        <Download className="h-3 w-3" />
                        Download PDF (QR)
                      </a>
                      <Link
                        href={`/verify/${doc.verifyHash}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                      >
                        Public Verify
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Payout</h2>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Gross Deal</dt>
                <dd className="font-medium">{formatIDR(payoutCalc.grossAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Estimasi PPh (2.5%)</dt>
                <dd className="font-medium text-rose-600">
                  -{formatIDR(payoutCalc.taxAmount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold">
                <dt>Net Payout</dt>
                <dd className="text-emerald-700">{formatIDR(payoutCalc.netAmount)}</dd>
              </div>
            </dl>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
              <strong>Aksi RBAC Tersedia untuk {user.role.replace("_", " ")}:</strong>{" "}
              {allowedActions.length > 0
                ? allowedActions.join(", ")
                : "Read-only pada status saat ini (mutasi interaktif hadir di Fase 2–4)."}
            </div>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
