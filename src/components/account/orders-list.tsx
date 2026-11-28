"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Package, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { account } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";
import { OrderReviewDialog } from "@/components/reviews/order-review-dialog";
import type { Order } from "@/types/domain";

/**
 * `order/all` rows name things differently from the shared `Order` type:
 * lines carry `name` and `totalPrice`, and the total is `grandTotal`.
 */
type BuyerRow = Omit<Order, "orderItems"> & {
  grandTotal?: number;
  storeId?: number | string | null;
  orderItems?: Array<{ id?: string; name?: string; title?: string; quantity: number; price: number; totalPrice?: number; total?: number }>;
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Ongoing" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const CLOSED = new Set(["delivered", "cancelled", "returned", "refunded", "completed"]);

export function OrdersList() {
  const [page, setPage] = React.useState(1);
  const [filter, setFilter] = React.useState("all");
  const [reviewing, setReviewing] = React.useState<BuyerRow | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["account", "orders", { page }],
    queryFn: () => account.orders({ page, take: 10 }),
    placeholderData: keepPreviousData,
  });

  // The endpoint has no status filter, so narrow the page we were given.
  const orders = (data?.items ?? []).filter((o) => {
    const status = String(o.status).toLowerCase();
    if (filter === "all") return true;
    if (filter === "open") return !CLOSED.has(status);
    if (filter === "delivered") return status === "delivered" || status === "completed";
    return status === "cancelled" || status === "returned" || status === "refunded";
  });

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold text-fg">My orders</h1>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value}>
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={Package}
          title="Could not load your orders"
          description="Something went wrong talking to the server. Please try again."
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filter === "all" ? "No orders yet" : "Nothing in this tab"}
          description={
            filter === "all"
              ? "Your orders and their tracking will appear here."
              : "Try another tab to see your other orders."
          }
          action={
            filter === "all" ? (
              <Button asChild>
                <Link href="/">Start shopping</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {(orders as BuyerRow[]).map((order) => {
            const items = (order.orderItems ?? order.items ?? []) as NonNullable<BuyerRow["orderItems"]>;
            const delivered = ["delivered", "completed"].includes(String(order.status).toLowerCase());
            return (
              <li key={String(order.id)}>
                <Card>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-fg">
                          {order.reference ?? order.order_id ?? `Order #${order.id}`}
                        </p>
                        <p className="text-xs text-fg-muted">
                          Placed {formatDate(order.createdAt)}
                          {items.length > 0 &&
                            ` · ${items.length} item${items.length === 1 ? "" : "s"}`}
                        </p>
                      </div>
                      <OrderStatusBadge status={String(order.status)} />
                    </div>

                    {items.length > 0 && (
                      <ul className="space-y-1 text-sm text-fg-secondary">
                        {items.slice(0, 3).map((item, i) => (
                          <li key={`${item.id}-${i}`} className="flex justify-between gap-3">
                            <span className="line-clamp-1">
                              {item.quantity} × {item.name ?? item.title}
                            </span>
                            <span className="shrink-0">
                              {formatPrice(item.totalPrice ?? item.total ?? item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                        {items.length > 3 && (
                          <li className="text-xs text-fg-muted">
                            + {items.length - 3} more item{items.length - 3 === 1 ? "" : "s"}
                          </li>
                        )}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <p className="text-sm">
                        <span className="text-fg-muted">Total </span>
                        <span className="font-bold text-fg">
                          {formatPrice(order.grandTotal ?? order.total_amount)}
                        </span>
                      </p>
                      <div className="flex gap-2">
                        {delivered && order.order_id && (
                          <Button size="sm" onClick={() => setReviewing(order)}>
                            <Star className="size-4" /> Review
                          </Button>
                        )}
                        <Button asChild variant="outline" size="sm">
                          <Link
                            href={`/track-order?ref=${encodeURIComponent(
                              String(order.reference ?? order.order_id ?? order.id),
                            )}`}
                          >
                            Track order
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
      )}

      {reviewing?.order_id && (
        <OrderReviewDialog
          open
          onOpenChange={(o) => !o && setReviewing(null)}
          orderId={reviewing.order_id}
          storeId={reviewing.storeId}
        />
      )}
    </div>
  );
}
