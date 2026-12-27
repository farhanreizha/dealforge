import { Wallet } from "lucide-react";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  FinancePayoutManager,
  type FinanceDealItem,
} from "@/components/finance-payout-manager";
import { formatIDR, terbilangIDR } from "@/lib/format";
import {
  buildCampaignBudgetData,
  buildDealFunnelData,
} from "@/modules/analytics/metrics";
import { calculatePayout } from "@/modules/deals/state-machine";
import { requireSessionUser } from "@/server/auth/session";
import {
  getAllCampaigns,
  getAllDealsWithContext,
} from "@/server/services/dashboard-data";

export default async function FinanceDashboardPage() {
  const user = await requireSessionUser(["finance"]);
  const [deals, campaigns] = await Promise.all([
    getAllDealsWithContext(user),
    getAllCampaigns(),
  ]);

  const financeDeals: FinanceDealItem[] = deals
    .filter((d) => d.status === "ready_for_finance" || d.status === "paid")
    .map((d) => {
      const calc = calculatePayout(d.agreedAmount);
      return {
        id: d.id,
        code: d.code,
        title: d.title,
        status: d.status,
        agreedAmount: d.agreedAmount,
        creatorName: d.creator?.name ?? "Creator",
        creatorOrganization: d.creator?.organization ?? "Independent",
        brandName: d.campaign?.brandName ?? "Brand",
        grossAmount: calc.grossAmount,
        taxAmount: calc.taxAmount,
        netAmount: calc.netAmount,
        payout: d.payout
          ? {
              status: d.payout.status,
              proofUrl: d.payout.proofUrl,
              paidAt: d.payout.paidAt,
            }
          : null,
        documents: d.documents.map((doc) => ({
          id: doc.id,
          docType: doc.docType,
          docNumber: doc.docNumber,
          verifyHash: doc.verifyHash,
        })),
      };
    });

  const pendingSettlementNet = financeDeals
    .filter((d) => d.status === "ready_for_finance")
    .reduce((acc, d) => acc + d.netAmount, 0);

  const settledNet = financeDeals
    .filter((d) => d.status === "paid")
    .reduce((acc, d) => acc + d.netAmount, 0);

  const funnelData = buildDealFunnelData(deals);
  const budgetData = buildCampaignBudgetData(campaigns);

  return (
    <DashboardShell
      user={user}
      title="Finance — Milestone-Gated Payouts & Reporting"
      subtitle="Only deals with all deliverables Live Verified enter the payout queue. Issue QR invoices, confirm transfers, and export Excel reports."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 md:col-span-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Wallet className="h-4 w-4" />
            Pending Net Payout (After PPh 2.5%)
          </span>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {formatIDR(pendingSettlementNet)}
          </p>
          <p className="mt-1 text-xs italic text-slate-600">
            Terbilang: {terbilangIDR(pendingSettlementNet)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">
            Total Paid Settled
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatIDR(settledNet)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {financeDeals.filter((d) => d.status === "paid").length} Paid ·{" "}
            {financeDeals.filter((d) => d.status === "ready_for_finance").length}{" "}
            Ready to Pay
          </p>
        </div>
      </div>

      <FinancePayoutManager deals={financeDeals} />

      <AnalyticsCharts funnelData={funnelData} budgetData={budgetData} />
    </DashboardShell>
  );
}
