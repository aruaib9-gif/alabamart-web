"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin, seller } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { formatDateTime, formatPrice } from "@/lib/utils";
import type {
  AdminOrder,
  AdminOrderDetail,
  AdminOrderItem,
  OrderAddress,
  OrderStatusEntry,
} from "@/types/admin";
import {
  BackLink,
  ConfirmDialog,
  DetailList,
  ErrorNotice,
  OrderStatusDialog,
  Panel,
  StatusBadge,
  humanize,
  orderCustomer,
  toastError,
} from "./shared";

/**
 * One order, for admins. Keyed on the 12-digit `order_id`; the numeric `id`
 * rides along in the query string because the status endpoints need it.
 *
 * Some older orders 404 on the detail endpoint. Rather than a dead end, the
 * page falls back to the row from the orders list and the status history.
 */
export function AdminOrderDetail({
  orderId,
  numericId,
  scope = "admin",
}: {
  orderId: string;
  numericId?: string;
  /** The seller centre reuses this page for its own orders. */
  scope?: "admin" | "seller";
}) {
  const isAdmin = scope === "admin";
  const listHref = isAdmin ? "/admin/orders" : "/seller/orders";
  const queryClient = useQueryClient();
  const [statusOpen, setStatusOpen] = React.useState(false);
  const [payOpen, setPayOpen] = React.useState(false);

  const detail = useQuery({
    queryKey: [scope, "order", orderId],
    queryFn: () =>
      isAdmin
        ? admin.order(orderId)
        : (seller.order(orderId) as unknown as Promise<AdminOrderDetail>),
    retry: (count, e) => !(e instanceof ApiError && e.isNotFound) && count < 2,
  });

  // Fallback source: the full list is usually already cached from the table.
  const list = useQuery({
    queryKey: isAdmin ? ["admin", "orders", "all"] : ["seller", "orders", "fallback"],
    queryFn: async () =>
      isAdmin
        ? admin.orders()
        : ((await seller.orders("me", { page: 1, take: 100 }))
            .items as unknown as AdminOrder[]),
    enabled: detail.isError,
  });
  const fromList: AdminOrder | undefined = list.data?.find((o) => o.order_id === orderId);

  const order: (AdminOrderDetail | AdminOrder) | undefined = detail.data ?? fromList;
  const id = order?.id ?? numericId;

  const history = useQuery({
    queryKey: ["admin", "order-status", id],
    queryFn: () => admin.orderStatusHistory(id!),
    enabled: !!id && !(detail.data as AdminOrderDetail | undefined)?.orderStatus?.length,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [scope, "order", orderId] });
    void queryClient.invalidateQueries({ queryKey: ["seller", "orders"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "order-status", id] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
  };

  const updateStatus = useMutation({
    mutationFn: (payload: { status: string; remark?: string; delivery_date?: string }) =>
      admin.updateOrderStatus(id!, payload),
    onSuccess: () => {
      toast.success("Order status updated");
      setStatusOpen(false);
      refresh();
    },
    onError: toastError("Could not update the order"),
  });

  const markPaid = useMutation({
    mutationFn: () => admin.markOrderPaid(id!),
    onSuccess: () => {
      toast.success("Payment marked as received");
      setPayOpen(false);
      refresh();
    },
    onError: toastError("Could not update the payment"),
  });

  if (detail.isPending || (detail.isError && list.isPending)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <>
        <BackLink href={listHref}>All orders</BackLink>
        <ErrorNotice
          error={detail.error}
          title={`Order #${orderId} could not be loaded`}
        />
      </>
    );
  }

  const full = detail.data;
  const customer = orderCustomer({ ...order, customer_name: full?.customer_name });
  const items: AdminOrderItem[] = full?.orderItems ?? [];
  const timeline: OrderStatusEntry[] = full?.orderStatus?.length
    ? full.orderStatus
    : (history.data ?? []);
  const address: OrderAddress = order.address ?? {};
  const payment = full?.orderPayment;
  const paid = String(payment?.status ?? "").toLowerCase() === "success";

  return (
    <>
      <BackLink href={listHref}>All orders</BackLink>
      <PageHeader
        title={`Order #${order.order_id}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
            {!paid && full && (
              <Button variant="outline" onClick={() => setPayOpen(true)}>
                <CreditCard className="size-4" /> Mark paid
              </Button>
            )}
            <Button onClick={() => setStatusOpen(true)} disabled={!id}>
              <RefreshCw className="size-4" /> Update status
            </Button>
          </div>
        }
      />

      {!full && (
        <div className="text-fg-secondary mb-4 rounded-lg border border-(--color-warning)/30 bg-(--color-warning-soft) px-4 py-3 text-sm">
          The detail endpoint has no record for this order, so line items and payment
          details are unavailable. The summary below comes from the orders list.
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        {order.is_guest_order && (
          <Badge variant="outline" size="md">
            Guest checkout
          </Badge>
        )}
        {order.is_multi_seller && (
          <Badge variant="info" size="md">
            Multi-seller
          </Badge>
        )}
        {payment?.status && (
          <Badge variant={paid ? "success" : "warning"} size="md">
            Payment {humanize(payment.status).toLowerCase()}
          </Badge>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-5">
          <Panel
            title={`Items${items.length ? ` (${items.length})` : ""}`}
            bodyClassName="p-0"
          >
            {items.length === 0 ? (
              <p className="text-fg-muted p-4 text-sm">
                {order.totalItems
                  ? `${order.totalItems} item(s); line detail unavailable.`
                  : "No items."}
              </p>
            ) : (
              <ul className="divide-y divide-(--border-subtle)">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 p-4">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- product hosts vary
                      <img
                        src={item.image}
                        alt=""
                        className="border-line size-14 shrink-0 rounded-md border bg-white object-contain"
                      />
                    ) : (
                      <span className="bg-surface-sunken size-14 shrink-0 rounded-md" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-fg line-clamp-2 text-sm font-medium">
                        {item.name}
                      </p>
                      <p className="text-fg-muted text-xs">
                        {item.sku ? `SKU ${item.sku} · ` : ""}
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatPrice(item.totalPrice)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <dl className="border-line space-y-1.5 border-t p-4 text-sm">
              <Row label="Subtotal" value={formatPrice(order.total)} />
              <Row label="Delivery" value={formatPrice(order.deliveryCharge ?? 0)} />
              {!!order.discount && (
                <Row label="Discount" value={`− ${formatPrice(order.discount)}`} />
              )}
              {!!order.tax && <Row label="Tax" value={formatPrice(order.tax)} />}
              <div className="border-line flex justify-between border-t pt-2 font-bold">
                <dt>Total</dt>
                <dd>{formatPrice(order.grandTotal)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Status history">
            {timeline.length === 0 ? (
              <p className="text-fg-muted text-sm">No status changes recorded.</p>
            ) : (
              <ol className="border-line relative space-y-4 border-l pl-5">
                {[...timeline]
                  .sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
                  )
                  .map((s, i) => (
                    <li key={`${s.status}-${s.createdAt}-${i}`}>
                      <span className="border-surface bg-brand-500 absolute -left-1.5 mt-1 size-3 rounded-full border-2" />
                      <div className="flex flex-wrap items-center gap-2">
                        <OrderStatusBadge status={s.status} />
                        <span className="text-fg-muted text-xs">
                          {formatDateTime(s.createdAt)}
                        </span>
                      </div>
                      {s.remark && (
                        <p className="text-fg-secondary mt-1 text-sm">{s.remark}</p>
                      )}
                    </li>
                  ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Customer">
            <DetailList
              items={[
                ["Name", customer.name],
                [
                  "Email",
                  customer.email ? (
                    <a
                      className="text-brand-600 hover:underline"
                      href={`mailto:${customer.email}`}
                    >
                      {customer.email}
                    </a>
                  ) : null,
                ],
                [
                  "Phone",
                  order.userDetails?.phone ?? order.guest_phone ?? address.phone_no,
                ],
                [
                  "Account",
                  order.userDetails ? (
                    isAdmin ? (
                      <Link
                        className="text-brand-600 hover:underline"
                        href={`/admin/users/${order.userDetails._id}`}
                      >
                        View user
                      </Link>
                    ) : (
                      "Registered buyer"
                    )
                  ) : (
                    "Guest checkout"
                  ),
                ],
              ]}
            />
          </Panel>

          <Panel title="Delivery address">
            <DetailList
              items={[
                ["Recipient", address.full_name ?? order.delivery_full_name],
                ["Phone", address.phone_no ?? order.delivery_phone],
                [
                  "Address",
                  [
                    address.full_address ?? address.address ?? order.delivery_address,
                    address.landmark,
                  ]
                    .filter(Boolean)
                    .join(", "),
                ],
                [
                  "City / state",
                  [
                    address.city ?? order.delivery_city,
                    address.state ?? order.delivery_state,
                  ]
                    .filter(Boolean)
                    .join(", "),
                ],
                ["Type", address.address_type],
                [
                  "Expected",
                  order.delivery_date ? formatDateTime(order.delivery_date) : null,
                ],
                ["Notes", order.order_notes],
              ]}
            />
          </Panel>

          {isAdmin && (
            <Panel title="Seller">
              <DetailList
                items={[
                  [
                    "Store",
                    order.storeDetails ? (
                      <Link
                        className="text-brand-600 hover:underline"
                        href={`/admin/sellers/${order.storeDetails.id}`}
                      >
                        {order.storeDetails.store_name}
                      </Link>
                    ) : null,
                  ],
                  ["Owner", order.storeDetails?.name],
                  ["Phone", order.storeDetails?.phone],
                  ["Address", order.storeDetails?.business_address],
                ]}
              />
            </Panel>
          )}

          <Panel title="Payment">
            <DetailList
              items={[
                ["Method", humanize(payment?.paymentType ?? order.paymentType)],
                [
                  "Status",
                  payment?.status ? <StatusBadge status={payment.status} /> : null,
                ],
                [
                  "Amount",
                  payment?.amount !== undefined ? formatPrice(payment.amount) : null,
                ],
                [
                  "Reference",
                  <span key="ref" className="font-mono text-xs">
                    {payment?.ref ?? order.payment_reference ?? "—"}
                  </span>,
                ],
                ["Collection", humanize(payment?.collection_mode)],
                ...(payment?.requires_manual_settlement
                  ? ([
                      [
                        "Manual settlement",
                        payment.manual_settlement_reason ?? "Required",
                      ],
                    ] as Array<[string, React.ReactNode]>)
                  : []),
              ]}
            />
          </Panel>
        </div>
      </div>

      <OrderStatusDialog
        open={statusOpen}
        onOpenChange={setStatusOpen}
        current={String(order.status)}
        loading={updateStatus.isPending}
        onSubmit={(p) => updateStatus.mutate(p)}
      />
      <ConfirmDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        title="Mark this order as paid?"
        description="Use this for pay-on-delivery orders once the money has been collected."
        confirmLabel="Mark paid"
        tone="primary"
        loading={markPaid.isPending}
        onConfirm={() => markPaid.mutate()}
      />
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-fg-secondary flex justify-between">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
