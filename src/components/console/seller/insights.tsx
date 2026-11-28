"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/console/console-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { seller } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { formatPrice } from "@/lib/utils";

/** Brand-derived categorical palette, ordered for contrast. */
const PALETTE = ["#f96a16", "#a10244", "#1570ef", "#0f9d58", "#d98300", "#6b7785"];

export function SellerInsights() {
  const { user } = useAuth();
  const storeId = user?.store_id ?? "";

  const orders = useQuery({
    queryKey: ["seller", "orders", storeId, { take: 100 }],
    queryFn: () => seller.orders(storeId, { page: 1, take: 100 }),
    enabled: Boolean(storeId),
  });

  const products = useQuery({
    queryKey: ["seller", "products", storeId, { take: 100 }],
    queryFn: () => seller.products(storeId, { page: 1, take: 100 }),
  });

  const rows = orders.data?.items ?? [];

  // Orders by status — the one breakdown we can compute reliably.
  const byStatus = Object.entries(
    rows.reduce<Record<string, number>>((acc, order) => {
      const key = String(order.status).toLowerCase().replace(/_/g, " ");
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  // Stock levels across the catalogue, bucketed.
  const stockBuckets = [
    { name: "Out of stock", value: 0 },
    { name: "Low (1–5)", value: 0 },
    { name: "Healthy (6–50)", value: 0 },
    { name: "Deep (50+)", value: 0 },
  ];
  for (const p of products.data?.items ?? []) {
    const n = Number(p.unit) || 0;
    if (n <= 0) stockBuckets[0].value++;
    else if (n <= 5) stockBuckets[1].value++;
    else if (n <= 50) stockBuckets[2].value++;
    else stockBuckets[3].value++;
  }

  const revenueByDay = Object.entries(
    rows.reduce<Record<string, number>>((acc, order) => {
      const d = new Date(order.createdAt);
      if (Number.isNaN(d.getTime())) return acc;
      const key = d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
      acc[key] = (acc[key] ?? 0) + Number(order.total_amount || 0);
      return acc;
    }, {}),
  )
    .slice(-14)
    .map(([label, revenue]) => ({ label, revenue }));

  const loading = orders.isPending || products.isPending;

  return (
    <>
      <PageHeader
        title="Insights"
        description="Computed from your most recent 100 orders and products."
      />

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      ) : rows.length === 0 && (products.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="Not enough data yet"
          description="Once you have products listed and orders coming in, this page fills with charts."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-sm font-bold text-fg">Revenue, last 14 active days</h2>
            </div>
            <CardContent>
              {revenueByDay.length === 0 ? (
                <EmptyState title="No revenue yet" className="border-0 py-10" />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByDay} margin={{ top: 8, right: 8, left: -12 }}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border-subtle)"
                        vertical={false}
                      />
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
                        tickFormatter={(v) =>
                          Number(v) >= 1000 ? `₦${Math.round(Number(v) / 1000)}k` : `₦${v}`
                        }
                      />
                      <Tooltip
                        formatter={(v) => [formatPrice(Number(v)), "Revenue"]}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid var(--border-subtle)",
                          background: "var(--surface)",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="revenue" fill="var(--color-brand-500)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-sm font-bold text-fg">Orders by status</h2>
            </div>
            <CardContent>
              {byStatus.length === 0 ? (
                <EmptyState title="No orders yet" className="border-0 py-10" />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={byStatus}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="55%"
                        outerRadius="80%"
                        paddingAngle={2}
                      >
                        {byStatus.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid var(--border-subtle)",
                          background: "var(--surface)",
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
                    {byStatus.map((s, i) => (
                      <li key={s.name} className="flex items-center gap-1.5 capitalize">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: PALETTE[i % PALETTE.length] }}
                        />
                        {s.name} ({s.value})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-sm font-bold text-fg">Stock health</h2>
            </div>
            <CardContent>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stockBuckets} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border-subtle)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(v) => [`${v} products`, ""]}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid var(--border-subtle)",
                        background: "var(--surface)",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {stockBuckets.map((_, i) => (
                        <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
