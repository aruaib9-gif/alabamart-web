"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { DateInput } from "@/components/ui/date-input";
import { Skeleton } from "@/components/ui/skeleton";
import { admin } from "@/lib/api";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

// ──────────────────────────────── shared bits ────────────────────────────────

function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-fg">{title}</h2>
          <p className="text-xs text-fg-muted">{subtitle}</p>
        </div>
        {action}
      </div>
      <div className="flex-1 p-4">{children}</div>
    </Card>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded px-2.5 py-1 text-xs font-medium transition-colors",
            value === o.value ? "bg-surface-sunken text-fg" : "text-fg-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

// ────────────────────────────── Orders per day ───────────────────────────────

interface DayPoint {
  date: string;
  label: string;
  orders: number;
  sales: number;
}

/**
 * `dashboard/statistics` returns the seven most recent days that had orders —
 * not the last seven calendar days — so the subtitle says exactly that, and
 * the x-axis shows the real dates (gaps included) rather than "Mon…Sun".
 */
export function OrdersPerDayChart() {
  const [measure, setMeasure] = React.useState<"orders" | "sales">("orders");
  const [view, setView] = React.useState<"chart" | "table">("chart");

  const stats = useQuery({ queryKey: ["admin", "statistics"], queryFn: () => admin.statistics() });

  const points: DayPoint[] = React.useMemo(() => {
    const raw =
      (stats.data as { orderStatistics?: Array<{ orderDate: string; orderCount: string; total: number }> } | undefined)
        ?.orderStatistics ?? [];
    return raw
      .map((d) => ({
        date: d.orderDate,
        label: shortDate(d.orderDate),
        orders: Number(d.orderCount) || 0,
        sales: Number(d.total) || 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [stats.data]);

  const totals = points.reduce((t, p) => ({ orders: t.orders + p.orders, sales: t.sales + p.sales }), { orders: 0, sales: 0 });
  const range = points.length ? `${points[0].label} – ${points[points.length - 1].label}` : "";

  return (
    <ChartCard
      title={measure === "orders" ? "Orders per day" : "Sales per day"}
      subtitle={
        points.length
          ? `The ${points.length} most recent days with orders · ${range}`
          : "The most recent days with orders"
      }
      action={
        <div className="flex flex-wrap gap-2">
          <Segmented
            label="Measure"
            value={measure}
            onChange={setMeasure}
            options={[
              { value: "orders", label: "Orders" },
              { value: "sales", label: "Sales" },
            ]}
          />
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "chart", label: "Chart" },
              { value: "table", label: "Table" },
            ]}
          />
        </div>
      }
    >
      {stats.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : stats.isError ? (
        <p className="py-16 text-center text-sm text-fg-muted">Order statistics could not be loaded.</p>
      ) : points.length === 0 ? (
        <p className="py-16 text-center text-sm text-fg-muted">No orders yet.</p>
      ) : (
        <>
          {/* Headline for the window, so the chart is never the only way to read the total. */}
          <p className="mb-3 text-sm text-fg-secondary">
            <span className="text-2xl font-bold tracking-tight text-fg">
              {measure === "orders" ? formatNumber(totals.orders) : formatPrice(totals.sales)}
            </span>{" "}
            across these days
          </p>
          {view === "chart" ? (
            <div className="h-60 w-full" role="img" aria-label={`${measure === "orders" ? "Orders" : "Sales"} per day, ${range}`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: measure === "sales" ? 4 : -16 }}>
                  <defs>
                    <linearGradient id="ordersPerDayFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-series-1)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--chart-series-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="4 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    width={measure === "sales" ? 56 : 40}
                    tickFormatter={(v: number) =>
                      measure === "sales" ? (v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`) : String(v)
                    }
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
                    content={({ active, payload }) => {
                      const p = active && payload?.[0]?.payload as DayPoint | undefined;
                      if (!p) return null;
                      return (
                        <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-(--shadow-overlay)">
                          <p className="font-semibold text-fg">
                            {new Date(p.date).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                          </p>
                          <p className="mt-1 text-fg-secondary">
                            {formatNumber(p.orders)} order{p.orders === 1 ? "" : "s"} · {formatPrice(p.sales)}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="linear"
                    dataKey={measure}
                    stroke="var(--chart-series-1)"
                    strokeWidth={2}
                    fill="url(#ordersPerDayFill)"
                    dot={{ r: 4, fill: "var(--chart-series-1)", stroke: "var(--surface)", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "var(--chart-series-1)", stroke: "var(--surface)", strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-fg-muted">
                  <th scope="col" className="py-2 font-semibold">Day</th>
                  <th scope="col" className="py-2 text-right font-semibold">Orders</th>
                  <th scope="col" className="py-2 text-right font-semibold">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border-subtle)">
                {[...points].reverse().map((p) => (
                  <tr key={p.date}>
                    <td className="py-2 text-fg">{p.label}</td>
                    <td className="py-2 text-right tabular-nums text-fg">{formatNumber(p.orders)}</td>
                    <td className="py-2 text-right tabular-nums text-fg">{formatPrice(p.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </ChartCard>
  );
}

// ───────────────────────────── Orders by status ──────────────────────────────

/** Lifecycle order: rows stay put when the date changes, so a status never jumps. */
const STATUS_ROWS: Array<{ key: string; label: string }> = [
  { key: "Pending Orders", label: "Pending" },
  { key: "Processing Orders", label: "Processing" },
  { key: "Packed Orders", label: "Packed" },
  { key: "Shipped Orders", label: "Shipped" },
  { key: "Out For Delivery Orders", label: "Out for delivery" },
  { key: "Delivered Orders", label: "Delivered" },
  { key: "Substitution Orders", label: "Substitution" },
  { key: "Cancelled Orders", label: "Cancelled" },
  { key: "Rejected Orders", label: "Rejected" },
  { key: "Failed Orders", label: "Failed" },
];

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * The old dashboard drew this as a ten-slice doughnut. Ten statuses is more
 * than colour alone can separate, so each status gets its own labelled bar in
 * one hue — the count is printed, and the length carries the comparison.
 */
export function OrdersByStatusChart() {
  const [date, setDate] = React.useState(todayIso);

  const stats = useQuery({
    queryKey: ["admin", "order-statistics", date],
    queryFn: () => admin.orderStatistics({ date }),
  });
  // The orders-per-day series gives the most recent day that actually had orders.
  const series = useQuery({ queryKey: ["admin", "statistics"], queryFn: () => admin.statistics() });
  const latestActive = React.useMemo(() => {
    const raw = (series.data as { orderStatistics?: Array<{ orderDate: string }> } | undefined)?.orderStatistics ?? [];
    return raw.map((d) => d.orderDate.slice(0, 10)).sort().at(-1);
  }, [series.data]);

  const data = stats.data as { orderStatistics?: Record<string, string>; totalOrders?: number } | undefined;
  const rows = STATUS_ROWS.map((s) => ({ ...s, count: Number(data?.orderStatistics?.[s.key] ?? 0) || 0 }));
  const total = Number(data?.totalOrders ?? rows.reduce((t, r) => t + r.count, 0));
  const max = Math.max(1, ...rows.map((r) => r.count));
  const isToday = date === todayIso();
  const dayLabel = isToday
    ? "today"
    : new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

  return (
    <ChartCard
      title="Orders by status"
      subtitle={`Orders placed ${dayLabel}`}
      action={
        <DateInput
          value={date}
          max={todayIso()}
          onChange={(v) => v && setDate(v)}
          clearable={false}
          className="w-40"
          aria-label="Day to break down"
        />
      }
    >
      {stats.isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : stats.isError ? (
        <p className="py-16 text-center text-sm text-fg-muted">The status breakdown could not be loaded.</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-fg-secondary">
            <span className="text-2xl font-bold tracking-tight text-fg">{formatNumber(total)}</span> order
            {total === 1 ? "" : "s"}
          </p>
          {total === 0 ? (
            <div className="py-8 text-center text-sm text-fg-muted">
              <p>No orders were placed {isToday ? "today" : "on this day"}.</p>
              {latestActive && latestActive !== date && (
                <button
                  type="button"
                  onClick={() => setDate(latestActive)}
                  className="mt-2 font-medium text-brand-600 hover:underline"
                >
                  Show {shortDate(`${latestActive}T00:00:00Z`)}, the latest day with orders
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-2" aria-label={`Orders by status, ${dayLabel}`}>
              {rows.map((r) => {
                const pct = total ? Math.round((r.count / total) * 100) : 0;
                return (
                  <li
                    key={r.key}
                    className="group grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 rounded px-1 py-0.5 text-xs hover:bg-surface-sunken"
                    title={`${r.label}: ${r.count} order${r.count === 1 ? "" : "s"} (${pct}% of the day)`}
                  >
                    <span className={cn("truncate", r.count ? "text-fg-secondary" : "text-fg-muted")}>{r.label}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-surface-sunken group-hover:bg-surface">
                      {r.count > 0 && (
                        <span
                          className="block h-full rounded-full bg-(--chart-series-1)"
                          style={{ width: `${Math.max(4, (r.count / max) * 100)}%` }}
                        />
                      )}
                    </span>
                    <span className={cn("text-right tabular-nums", r.count ? "font-semibold text-fg" : "text-fg-muted")}>
                      {r.count}
                      {r.count > 0 && <span className="ml-1 font-normal text-fg-muted">{pct}%</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </ChartCard>
  );
}
