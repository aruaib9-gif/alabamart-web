"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatPrice } from "@/lib/utils";
import type { Order } from "@/types/domain";

/**
 * Buckets the orders we have by day. The API has no time-series endpoint, so
 * this charts the loaded page rather than inventing numbers — the empty state
 * says so when there is nothing to plot.
 */
function toSeries(orders: Order[]) {
  const byDay = new Map<string, number>();
  for (const order of orders) {
    const date = new Date(order.createdAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = date.toISOString().slice(0, 10);
    // Seller order rows carry `grandTotal`; `total_amount` is the legacy name.
    const value = (order as Order & { grandTotal?: number }).grandTotal ?? order.total_amount;
    byDay.set(key, (byDay.get(key) ?? 0) + Number(value || 0));
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({
      date,
      label: new Date(date).toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
      revenue,
    }));
}

export function RevenueChart({ orders, loading }: { orders: Order[]; loading?: boolean }) {
  if (loading) return <Skeleton className="h-64 w-full" />;

  const data = toSeries(orders);
  if (data.length === 0) {
    return (
      <EmptyState
        title="No revenue to chart yet"
        description="Once you have orders, daily revenue will be plotted here."
        className="border-0 py-10"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--text-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--text-muted)" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `₦${Number(v) >= 1000 ? `${Math.round(Number(v) / 1000)}k` : v}`}
          />
          <Tooltip
            formatter={(value) => [formatPrice(Number(value)), "Revenue"]}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--surface)",
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="var(--color-brand-500)"
            strokeWidth={2}
            fill="url(#revenueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
