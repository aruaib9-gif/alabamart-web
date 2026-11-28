"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/console/console-shell";
import { StatCard } from "@/components/console/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { seller } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { formatDate, formatNumber, formatPrice } from "@/lib/utils";
import { RevenueChart } from "./revenue-chart";

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function SellerDashboard() {
  const { user } = useAuth();
  const storeId = user?.store_id ?? "";

  const dashboard = useQuery({
    queryKey: ["seller", "dashboard", storeId],
    queryFn: () => seller.dashboard(storeId),
    enabled: Boolean(storeId),
  });

  const orders = useQuery({
    queryKey: ["seller", "orders", storeId, { take: 5 }],
    queryFn: () => seller.orders(storeId, { page: 1, take: 5 }),
    enabled: Boolean(storeId),
  });

  const products = useQuery({
    queryKey: ["seller", "products", storeId, { take: 1 }],
    queryFn: () => seller.products(storeId, { page: 1, take: 1 }),
    enabled: Boolean(storeId),
  });

  const due = useQuery({
    queryKey: ["seller", "settlement-summary", storeId],
    queryFn: () => seller.settlementSummary(storeId),
    enabled: Boolean(storeId),
  });

  const d = dashboard.data ?? {};
  // The dashboard endpoint has no pending figure; count it from recent orders.
  const pendingCount = orders.data
    ? orders.data.items.filter((o) => ["pending", "processing"].includes(String(o.status).toLowerCase())).length
    : null;
  const loading = dashboard.isPending;
  const statsFailed = dashboard.isError;

  if (!storeId && !loading) {
    return (
      <>
        <PageHeader title="Seller centre" />
        <EmptyState
          icon={Package}
          title="No store linked to this account"
          description="Your account is not yet attached to a store. Register as a seller, or contact support if you believe this is an error."
          action={
            <Button asChild>
              <Link href="/sell">Register a store</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`Welcome back${user?.first_name ? `, ${user.first_name}` : ""}`}
        description="Here is how your store is performing."
        action={
          <Button asChild>
            <Link href="/seller/products/new">
              <Plus className="size-4" /> Add product
            </Link>
          </Button>
        }
      />

      {statsFailed && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-(--color-danger)/30 bg-(--color-danger-soft) px-4 py-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-(--color-danger)" />
          <div className="text-sm">
            <p className="font-semibold text-(--color-danger)">
              Could not load your store figures
            </p>
            <p className="text-fg-secondary">
              The dashboard endpoint rejected the request. Your session may have expired, or
              your store may not be approved yet.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue"
          value={formatPrice(num(d.totalRevenue))}
          icon={Banknote}
          loading={loading}
          error={statsFailed}
          hint="Value of paid orders"
        />
        <StatCard
          label="Orders"
          value={formatNumber(num(d.totalOrders))}
          icon={ShoppingBag}
          loading={loading}
          error={statsFailed}
          hint={pendingCount !== null ? `${formatNumber(pendingCount)} in your latest orders need action` : undefined}
        />
        <StatCard
          label="Products listed"
          value={formatNumber(num(d.totalProducts) || products.data?.totalItems || 0)}
          icon={Package}
          loading={loading && products.isPending}
          error={statsFailed && products.isError}
        />
        <StatCard
          label="Due to you"
          value={formatPrice(due.data?.amountToSettle ?? 0)}
          icon={Wallet}
          loading={due.isPending}
          error={due.isError}
          hint="Earned, not yet paid out"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-fg">Revenue over time</h2>
            <TrendingUp className="size-4 text-fg-muted" />
          </div>
          <CardContent>
            <RevenueChart orders={orders.data?.items ?? []} loading={orders.isPending} />
          </CardContent>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-fg">Recent orders</h2>
            <Link href="/seller/orders" className="text-sm font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <CardContent>
            {orders.isPending ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (orders.data?.items.length ?? 0) === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="Orders from buyers will appear here."
                className="border-0 py-8"
              />
            ) : (
              <ul className="divide-y divide-(--border-subtle)">
                {orders.data?.items.map((order) => (
                  <li key={String(order.id)} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">
                        {order.reference ?? order.order_id ?? `#${order.id}`}
                      </p>
                      <p className="text-xs text-fg-muted">{formatDate(order.createdAt)}</p>
                    </div>
                    <OrderStatusBadge status={String(order.status)} />
                    <p className="shrink-0 text-sm font-semibold text-fg">
                      {formatPrice(order.total_amount)}
                    </p>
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
