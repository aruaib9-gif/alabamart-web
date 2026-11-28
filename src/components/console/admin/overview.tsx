"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  Package,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/console/console-shell";
import { StatCard } from "@/components/console/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin } from "@/lib/api";
import { formatDate, formatNumber, formatPrice } from "@/lib/utils";
import { orderCustomer } from "./shared";
import { OrdersByStatusChart, OrdersPerDayChart } from "./overview-charts";

/** Reads a count from whichever key the backend happens to use. */
function pick(source: Record<string, unknown> | undefined, ...keys: string[]): number {
  if (!source) return 0;
  for (const key of keys) {
    const value = source[key];
    const n = Number(value);
    if (Number.isFinite(n) && value !== null && value !== "") return n;
  }
  return 0;
}

export function AdminOverview() {
  const counts = useQuery({
    queryKey: ["admin", "counts"],
    queryFn: () => admin.counts(),
  });

  const dashboard = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => admin.dashboard(),
  });

  // `order/getall` returns every order (newest first) and ignores `take`;
  // share the cache with the orders table and show the head of the list.
  const orders = useQuery({
    queryKey: ["admin", "orders", "all"],
    queryFn: () => admin.orders(),
    select: (rows) => rows.slice(0, 6),
  });

  const sales = useQuery({
    queryKey: ["admin", "statistics"],
    queryFn: () => admin.statistics(),
  });

  const pending = useQuery({
    queryKey: ["admin", "approval-counts"],
    queryFn: async () => {
      const [stores, subaccounts, boosts] = await Promise.all([
        admin.stores({ page: 1, take: 1, sellerStatus: "pending" }).catch(() => null),
        admin.subaccountsPending({ page: 1, take: 1 }).catch(() => null),
        admin.boostRequests({ page: 1, take: 1, status: "pending" }).catch(() => null),
      ]);
      return {
        stores: stores?.totalItems ?? null,
        subaccounts: subaccounts?.totalItems ?? null,
        boosts: boosts?.totalItems ?? null,
      };
    },
  });

  const stores = useQuery({
    queryKey: ["admin", "stores", { take: 5 }],
    queryFn: () => admin.stores({ page: 1, take: 5 }),
  });

  const data = { ...(dashboard.data ?? {}), ...(counts.data ?? {}) } as Record<string, unknown>;

  // `dashboard/statistics` is a per-day series of recent paid orders.
  const series = ((sales.data as { orderStatistics?: Array<{ orderCount: string; total: number }> } | undefined)
    ?.orderStatistics ?? []);
  const recentSales = series.reduce(
    (acc, d) => ({ total: acc.total + (Number(d.total) || 0), orders: acc.orders + (Number(d.orderCount) || 0), days: acc.days + 1 }),
    { total: 0, orders: 0, days: 0 },
  );
  const loading = counts.isPending && dashboard.isPending;
  // Both summary endpoints failing means the figures are unknown, not zero.
  const statsFailed = counts.isError && dashboard.isError;

  return (
    <>
      <PageHeader
        title="Marketplace overview"
        description="Everything happening across Alaba Marketplace right now."
      />

      {statsFailed && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-(--color-danger)/30 bg-(--color-danger-soft) px-4 py-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-(--color-danger)" />
          <div className="text-sm">
            <p className="font-semibold text-(--color-danger)">
              Could not load the summary figures
            </p>
            <p className="text-fg-secondary">
              The dashboard endpoints rejected the request. Your session may have expired, or
              this account may not have reporting access.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Recent sales"
          value={formatPrice(recentSales.total)}
          hint={recentSales.days ? `${formatNumber(recentSales.orders)} orders on ${recentSales.days} trading days` : undefined}
          icon={Banknote}
          loading={sales.isPending}
          error={sales.isError}
        />
        <StatCard
          label="Orders"
          value={formatNumber(pick(data, "orderCount", "orders", "totalOrders"))}
          hint={`${formatNumber(pick(data, "guestOrderCount"))} from guests`}
          icon={ShoppingBag}
          loading={loading}
          error={statsFailed}
        />
        <StatCard
          label="Products"
          value={formatNumber(pick(data, "productsCount", "products", "totalProducts"))}
          icon={Package}
          loading={loading}
          error={statsFailed}
        />
        <StatCard
          label="Sellers"
          value={formatNumber(pick(data, "sellerCount", "stores", "sellers"))}
          icon={Store}
          loading={loading}
          error={statsFailed}
        />
        <StatCard
          label="Registered users"
          value={formatNumber(pick(data, "userCount", "users", "totalUsers"))}
          icon={Users}
          loading={loading}
          error={statsFailed}
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Stores awaiting KYC", n: pending.data?.stores, href: "/admin/seller-requests" },
          { label: "Payout accounts to approve", n: pending.data?.subaccounts, href: "/admin/subaccounts" },
          { label: "Boost requests to review", n: pending.data?.boosts, href: "/admin/boosts" },
        ].map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3 transition-colors hover:border-brand-300"
          >
            <span className="text-sm text-fg-secondary">{q.label}</span>
            {pending.isPending ? (
              <Skeleton className="h-6 w-8" />
            ) : (
              <span className={q.n ? "text-lg font-bold text-brand-600" : "text-lg font-bold text-fg-muted"}>
                {q.n === null || q.n === undefined ? "—" : formatNumber(q.n)}
              </span>
            )}
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[3fr_2fr]">
        <OrdersPerDayChart />
        <OrdersByStatusChart />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[3fr_2fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-fg">Latest orders</h2>
            <Link href="/admin/orders" className="text-sm font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <CardContent>
            {orders.isPending ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (orders.data?.length ?? 0) === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                className="border-0 py-8"
              />
            ) : (
              <ul className="divide-y divide-(--border-subtle)">
                {orders.data?.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders/${order.order_id}?id=${order.id}`}
                      className="flex items-center gap-3 py-2.5 hover:opacity-80"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-fg">#{order.order_id}</p>
                        <p className="truncate text-xs text-fg-muted">
                          {formatDate(order.createdAt)} · {orderCustomer(order).name}
                        </p>
                      </div>
                      <OrderStatusBadge status={String(order.status)} />
                      <p className="shrink-0 text-sm font-semibold text-fg">
                        {formatPrice(order.grandTotal)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-fg">Recently added stores</h2>
            <Link href="/admin/sellers" className="text-sm font-medium text-brand-600 hover:underline">
              Manage
            </Link>
          </div>
          <CardContent>
            {stores.isPending ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (stores.data?.items.length ?? 0) === 0 ? (
              <EmptyState icon={Store} title="No stores yet" className="border-0 py-8" />
            ) : (
              <ul className="divide-y divide-(--border-subtle)">
                {stores.data?.items.map((store) => (
                  <li key={String(store.id)} className="relative flex items-center gap-3 py-2.5 hover:opacity-80">
                    <Link href={`/admin/sellers/${store.id}`} className="absolute inset-0" aria-label={store.store_name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">{store.store_name}</p>
                      <p className="text-xs text-fg-muted">
                        {store.business_types?.join(", ") || "—"}
                      </p>
                    </div>
                    <Badge
                      variant={
                        String(store.status).toLowerCase() === "approved" ? "success" : "warning"
                      }
                    >
                      {store.status ?? "pending"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
