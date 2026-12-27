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
import type {
  CampaignBudgetPoint,
  DealFunnelPoint,
} from "@/modules/analytics/metrics";
import { formatIDR } from "@/lib/format";

interface Props {
  funnelData: DealFunnelPoint[];
  budgetData: CampaignBudgetPoint[];
}

export function AnalyticsCharts({ funnelData, budgetData }: Props) {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          Deal Pipeline Funnel (Count by Stage)
        </h2>
        <p className="text-xs text-slate-500">
          Distribution of sponsorship deals across lifecycle stages.
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={funnelData}
              margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <Tooltip
                formatter={(value) => [`${String(value ?? 0)} deal(s)`, "Deals"]}
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          Campaign Budget Burn-Rate (IDR)
        </h2>
        <p className="text-xs text-slate-500">
          Committed spend vs remaining budget per campaign.
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={budgetData}
              margin={{ top: 8, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "#475569" }}
                interval={0}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#475569" }}
                tickFormatter={(v: number) => `${Math.round(v / 1_000_000)}M`}
              />
              <Tooltip
                formatter={(value) => formatIDR(Number(value ?? 0))}
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <Bar
                dataKey="spentBudget"
                name="Committed Spend"
                stackId="a"
                fill="#059669"
                radius={[0, 0, 4, 4]}
              />
              <Bar
                dataKey="remainingBudget"
                name="Remaining Budget"
                stackId="a"
                fill="#cbd5e1"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
