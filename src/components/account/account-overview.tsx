"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, MapPin, Package, Settings } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { account } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useUiStore } from "@/store/ui-store";
import { formatDate, formatPrice, initials } from "@/lib/utils";

const shortcuts = [
  { href: "/account/orders", label: "My orders", description: "Track and manage", icon: Package },
  { href: "/account/wishlist", label: "Saved items", description: "Your wishlist", icon: Heart },
  { href: "/account/addresses", label: "Addresses", description: "Delivery details", icon: MapPin },
  { href: "/account/settings", label: "Settings", description: "Profile & password", icon: Settings },
];

export function AccountOverview() {
  const { user } = useAuth();
  const wishlistCount = useUiStore((s) => s.wishlist.length);

  const orders = useQuery({
    queryKey: ["account", "orders", { take: 3 }],
    queryFn: () => account.orders({ page: 1, take: 3 }),
  });

  const displayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.name || "there";

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-500 text-lg font-bold text-white">
            {initials(displayName)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold text-fg">Hello, {displayName}</h1>
            <p className="truncate text-sm text-fg-muted">{user?.email}</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/account/settings">Edit profile</Link>
          </Button>
        </CardContent>
      </Card>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {shortcuts.map(({ href, label, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-4 transition-shadow hover:shadow-(--shadow-raised)"
            >
              <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-600">
                <Icon className="size-4" />
              </span>
              <span className="text-sm font-semibold text-fg">{label}</span>
              <span className="text-xs text-fg-muted">
                {href === "/account/wishlist" && wishlistCount > 0
                  ? `${wishlistCount} item${wishlistCount === 1 ? "" : "s"}`
                  : description}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Card>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-sm font-bold text-fg">Recent orders</h2>
          <Link href="/account/orders" className="text-sm font-medium text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        <CardContent>
          {orders.isPending ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : orders.isError || (orders.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No orders yet"
              description="When you place an order it will show up here with live tracking."
              action={
                <Button asChild>
                  <Link href="/">Start shopping</Link>
                </Button>
              }
              className="border-0 py-8"
            />
          ) : (
            <ul className="divide-y divide-(--border-subtle)">
              {orders.data?.items.map((order) => (
                <li key={String(order.id)} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-fg">
                      {order.reference ?? order.order_id ?? `Order #${order.id}`}
                    </p>
                    <p className="text-xs text-fg-muted">{formatDate(order.createdAt)}</p>
                  </div>
                  <OrderStatusBadge status={String(order.status)} />
                  <p className="text-sm font-bold text-fg">{formatPrice(order.total_amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
