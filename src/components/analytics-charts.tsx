"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState, SectionHeader, SurfaceCard } from "@/components/ui";
import { formatIDR } from "@/lib/format";
import type {
  CampaignBudgetPoint,
  DealFunnelPoint,
} from "@/modules/analytics/metrics";

interface Props {
  funnelData: DealFunnelPoint[];
  budgetData: CampaignBudgetPoint[];
}

export function AnalyticsCharts({ funnelData, budgetData }: Props) {
  const hasOverrun = budgetData.some((point) => point.overrunAmount > 0);
  const budgetChartData = budgetData.map((point) => ({
    ...point,
    withinBudgetSpend: Math.min(point.spentBudget, point.totalBudget),
  }));

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <SurfaceCard>
        <SectionHeader
          title="Deal Pipeline Funnel (Count by Stage)"
          subtitle="Distribution of sponsorship deals across lifecycle stages."
        />
        {funnelData.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No deal pipeline data yet"
            description="Deals will populate the funnel chart as pitches are submitted and progressed."
          />
        ) : (
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
                />
                <Tooltip
                  formatter={(value) => [
                    `${String(value ?? 0)} deal(s)`,
                    "Deals",
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--ink)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="var(--accent)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeader
          title="Campaign Budget Burn-Rate (IDR)"
          subtitle="Committed spend, remaining allocation, and any soft budget overruns per campaign."
        />
        {budgetChartData.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No campaign budget data yet"
            description="Budget utilization bars appear once sponsorship campaigns are created."
          />
        ) : (
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={budgetChartData}
                margin={{ top: 8, right: 12, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
                  tickFormatter={(v: number) => `${Math.round(v / 1_000_000)}M`}
                />
                <Tooltip
                  formatter={(value) => formatIDR(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface-elevated)",
                    color: "var(--ink)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px" }}
                  formatter={(value) => (
                    <span className="text-ink-secondary">{value}</span>
                  )}
                />
                <Bar
                  dataKey="withinBudgetSpend"
                  name="Committed Spend"
                  stackId="budget"
                  fill="var(--verified)"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="remainingBudget"
                  name="Remaining Budget"
                  stackId="budget"
                  fill="var(--border)"
                  radius={hasOverrun ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                />
                {hasOverrun && (
                  <Bar
                    dataKey="overrunAmount"
                    name="Budget Overrun"
                    stackId="budget"
                    fill="var(--warning)"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SurfaceCard>
    </section>
  );
}
