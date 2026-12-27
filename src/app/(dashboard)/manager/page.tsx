import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock, MessageSquareWarning } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealStatusBadge, DeliverableStatusBadge } from "@/components/status-badge";
import { formatIDR } from "@/lib/format";
import { requireSessionUser } from "@/server/auth/session";
import { getAllDealsWithContext } from "@/server/services/dashboard-data";

export default async function ManagerDashboardPage() {
  const user = await requireSessionUser(["campaign_manager"]);
  const deals = await getAllDealsWithContext(user);

  const submittedCount = deals.filter((d) => d.status === "submitted").length;
  const activeCount = deals.filter((d) => d.status === "active").length;
  const revisionDeliverables = deals.flatMap((d) =>
    d.deliverables
      .filter((del) => del.status === "in_review" || del.status === "revision_requested")
      .map((del) => ({ ...del, dealCode: d.code, dealId: d.id, creatorName: d.creator?.name }))
  );

  return (
    <DashboardShell
      user={user}
      title="Campaign Manager — Review Queue"
      subtitle="Tinjau pitch masuk, kelola catatan revisi ber-timestamp, dan verifikasi konten tayang."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Clock className="h-5 w-5 text-blue-600" />
          <p className="mt-2 text-2xl font-bold">{submittedCount}</p>
          <p className="text-xs text-slate-500">Pitch Menunggu Review</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <CheckCircle2 className="h-5 w-5 text-indigo-600" />
          <p className="mt-2 text-2xl font-bold">{activeCount}</p>
          <p className="text-xs text-slate-500">Deal Dalam Produksi</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <MessageSquareWarning className="h-5 w-5 text-amber-600" />
          <p className="mt-2 text-2xl font-bold">{revisionDeliverables.length}</p>
          <p className="text-xs text-slate-500">Deliverable Butuh Aksi / Revisi</p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">Semua Deal & Status Review</h2>
        <div className="mt-4 divide-y divide-slate-100">
          {deals.map((deal) => (
            <div
              key={deal.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">{deal.code}</span>
                  <DealStatusBadge status={deal.status} />
                </div>
                <p className="mt-1 font-semibold text-slate-900">{deal.title}</p>
                <p className="text-xs text-slate-500">
                  Creator: {deal.creator?.name} · Brand: {deal.campaign?.brandName}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-slate-800">
                  {formatIDR(deal.agreedAmount)}
                </span>
                <Link
                  href={`/deals/${deal.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Review Deal
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">
          Deliverable Dalam Siklus Revisi / Review
        </h2>
        <div className="mt-4 space-y-3">
          {revisionDeliverables.map((del) => (
            <Link
              key={del.id}
              href={`/deals/${del.dealId}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 hover:border-indigo-300"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{del.title}</p>
                <p className="text-xs text-slate-500">
                  {del.dealCode} · {del.creatorName} · Tenggat {del.dueDate}
                </p>
              </div>
              <DeliverableStatusBadge status={del.status} />
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
