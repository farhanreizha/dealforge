import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { DashboardShell } from "@/components/dashboard-shell";
import { FinancePayoutManager } from "@/components/finance-payout-manager";
import { StatCard } from "@/components/ui";
import { formatIDR, terbilangIDR } from "@/lib/format";
import { buildFinanceWorkspace, workspaceQueries } from "@/modules/workspace";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Finance & Payouts — DealForge",
  description:
    "Issue QR-verifiable invoices with 2.5% PPh withholding, confirm creator payouts, monitor campaign budgets, and export Excel reports.",
};

export default async function FinanceDashboardPage() {
  const user = await requireSessionUser(["finance"]);
  const [deals, campaigns] = await Promise.all([
    workspaceQueries.listVisibleDeals(user),
    workspaceQueries.listCampaigns(),
  ]);

  const workspace = buildFinanceWorkspace(deals, campaigns);

  return (
    <DashboardShell
      user={user}
      title="Finance — Milestone-Gated Payouts & Reporting"
      subtitle="Only deals with all deliverables Live Verified enter the payout queue. Issue QR invoices, confirm transfers, and export Excel reports."
      activeDealHref={workspace.activeDealHref}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          tone="verified"
          className="md:col-span-2"
          label="Pending Net Payout (After PPh 2.5%)"
          value={formatIDR(workspace.pendingSettlementNet)}
          icon={<Wallet aria-hidden="true" className="h-4 w-4 text-verified" />}
          hint={
            <span className="italic text-ink-secondary">
              Spelled out:{" "}
              <span lang="id">
                {terbilangIDR(workspace.pendingSettlementNet)}
              </span>
            </span>
          }
        />

        <StatCard
          label="Total Paid Settled"
          value={
            <span className="text-verified">
              {formatIDR(workspace.settledNet)}
            </span>
          }
          hint={
            <span className="font-mono tabular-nums">
              {workspace.paidCount} Paid · {workspace.readyCount} Ready to Pay
            </span>
          }
        />
      </div>

      <FinancePayoutManager deals={workspace.financeDeals} />

      <AnalyticsCharts
        funnelData={workspace.funnelData}
        budgetData={workspace.budgetData}
      />
    </DashboardShell>
  );
}
