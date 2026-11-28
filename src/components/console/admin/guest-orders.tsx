"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/utils";
import type { GuestOrder, OrderAddress } from "@/types/admin";
import {
  BackLink,
  DetailList,
  ErrorNotice,
  ORDER_STATUSES,
  OrderStatusDialog,
  Panel,
  SearchBox,
  StatusBadge,
  Toolbar,
  humanize,
  orderCustomer,
  toastError,
  usePagedSlice,
} from "./shared";

const PAGE_SIZE = 20;

/**
 * Checkouts made without an account. The list pages and filters by status on
 * the server; it ignores search, so a search loads every match for the status
 * and narrows them here.
 */
export function AdminGuestOrders() {
  const router = useRouter();
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState("");
  const [search, setSearch] = React.useState("");
  const q = useDebounce(search, 300).trim().toLowerCase();

  const paged = useQuery({
    queryKey: ["admin", "guest-orders", { page, status }],
    queryFn: () => admin.guestOrders({ page, take: PAGE_SIZE, status: status || undefined }),
    placeholderData: keepPreviousData,
    enabled: !q,
  });

  const everything = useQuery({
    queryKey: ["admin", "guest-orders", "all", { status }],
    queryFn: () => admin.guestOrders({ page: 1, take: 1000, status: status || undefined }),
    enabled: !!q,
  });

  const matches = React.useMemo(
    () =>
      (everything.data?.items ?? []).filter((o) =>
        [o.order_id, o.guest_email, o.guest_first_name, o.guest_last_name, o.guest_phone, o.store?.store_name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q)),
      ),
    [everything.data, q],
  );
  const local = usePagedSlice(matches, PAGE_SIZE, `${q}|${status}`);

  const rows = q ? local.items : (paged.data?.items ?? []);
  const loading = q ? everything.isPending : paged.isPending;
  const error = q ? everything.error : paged.error;
  const totalPages = q ? local.totalPages : (paged.data?.totalPages ?? 1);
  const currentPage = q ? local.page : page;

  const columns: Column<GuestOrder>[] = [
    { key: "ref", header: "Order", cell: (o) => <span className="font-medium">#{o.order_id}</span> },
    {
      key: "guest",
      header: "Guest",
      cell: (o) => {
        const c = orderCustomer(o);
        return (
          <span className="block min-w-0">
            <span className="block truncate">{c.name}</span>
            <span className="block truncate text-xs text-fg-muted">{o.guest_email}</span>
          </span>
        );
      },
    },
    {
      key: "store",
      header: "Store",
      cell: (o) => (
        <span className="text-fg-muted">
          {o.store?.store_name ?? "—"}
          {(o.stores?.length ?? 0) > 1 ? ` +${(o.stores?.length ?? 1) - 1}` : ""}
        </span>
      ),
    },
    { key: "date", header: "Placed", cell: (o) => <span className="text-fg-muted">{formatDateTime(o.createdAt)}</span> },
    {
      key: "payment",
      header: "Payment",
      cell: (o) => (o.payment?.status ? <StatusBadge status={o.payment.status} /> : "—"),
    },
    {
      key: "total",
      header: "Total",
      className: "text-right",
      cell: (o) => <span className="font-semibold">{formatPrice(o.grandTotal)}</span>,
    },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Guest orders"
        description={
          q
            ? `${formatNumber(matches.length)} matching orders`
            : paged.data
              ? `${formatNumber(paged.data.totalItems)} checkouts without an account`
              : "Checkouts made without an account."
        }
      />
      <Toolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="Order ID, email, name or phone" />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-48"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </Select>
      </Toolbar>

      {error ? (
        <ErrorNotice error={error} title="Could not load guest orders" />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(o) => o.id}
          loading={loading}
          onRowClick={(o) => router.push(`/admin/guest-orders/${o.id}`)}
          emptyTitle="No guest orders"
          emptyDescription="Try another status or clear the search."
        />
      )}

      {totalPages > 1 && (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onChange={q ? local.setPage : setPage}
          className="mt-6"
        />
      )}
    </>
  );
}

export function AdminGuestOrderDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const { data: order, isPending, error } = useQuery({
    queryKey: ["admin", "guest-order", id],
    queryFn: () => admin.guestOrder(id),
  });

  const update = useMutation({
    mutationFn: (payload: { status: string; remark?: string; delivery_date?: string }) =>
      admin.updateGuestOrderStatus(id, payload),
    onSuccess: () => {
      toast.success("Order status updated");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["admin", "guest-order", id] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "guest-orders"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
    onError: toastError("Could not update the order"),
  });

  if (isPending) return <Skeleton className="h-96 w-full" />;
  if (error || !order)
    return (
      <>
        <BackLink href="/admin/guest-orders">Guest orders</BackLink>
        <ErrorNotice error={error} title="Could not load this order" />
      </>
    );

  const addr: OrderAddress = order.delivery_address ?? order.address ?? {};
  const customer = orderCustomer(order);

  return (
    <>
      <BackLink href="/admin/guest-orders">Guest orders</BackLink>
      <PageHeader
        title={`Guest order #${order.order_id}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <Button onClick={() => setOpen(true)}>
            <RefreshCw className="size-4" /> Update status
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <OrderStatusBadge status={order.status} />
        {order.payment?.status && <StatusBadge status={order.payment.status} />}
      </div>

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-5">
          <Panel title={`Items (${order.items?.length ?? 0})`} bodyClassName="p-0">
            <ul className="divide-y divide-(--border-subtle)">
              {(order.items ?? []).map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-4">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- product hosts vary
                    <img src={item.image} alt="" className="size-14 shrink-0 rounded-md border border-line bg-white object-contain" />
                  ) : (
                    <span className="size-14 shrink-0 rounded-md bg-surface-sunken" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-fg-muted">
                      {item.sku ? `SKU ${item.sku} · ` : ""}
                      {item.quantity} × {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(item.totalPrice)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line p-4 text-sm">
              <div className="flex justify-between text-fg-secondary"><dt>Subtotal</dt><dd>{formatPrice(order.total)}</dd></div>
              <div className="flex justify-between text-fg-secondary"><dt>Delivery</dt><dd>{formatPrice(order.deliveryCharge ?? 0)}</dd></div>
              {!!order.discount && <div className="flex justify-between text-fg-secondary"><dt>Discount</dt><dd>− {formatPrice(order.discount)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 font-bold"><dt>Total</dt><dd>{formatPrice(order.grandTotal)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Status history">
            {(order.orderStatus ?? []).length === 0 ? (
              <p className="text-sm text-fg-muted">No status changes recorded.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-line pl-5">
                {[...(order.orderStatus ?? [])]
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((s, i) => (
                    <li key={`${s.status}-${i}`}>
                      <span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-surface bg-brand-500" />
                      <div className="flex flex-wrap items-center gap-2">
                        <OrderStatusBadge status={s.status} />
                        <span className="text-xs text-fg-muted">{formatDateTime(s.createdAt)}</span>
                      </div>
                      {s.remark && <p className="mt-1 text-sm text-fg-secondary">{s.remark}</p>}
                    </li>
                  ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Guest">
            <DetailList
              items={[
                ["Name", customer.name],
                ["Email", order.guest_email ? <a className="text-brand-600 hover:underline" href={`mailto:${order.guest_email}`}>{order.guest_email}</a> : null],
                ["Phone", order.guest_phone],
              ]}
            />
          </Panel>
          <Panel title="Delivery">
            <DetailList
              items={[
                ["Recipient", addr.full_name],
                ["Phone", addr.phone_no ?? addr.phone],
                ["Address", [addr.full_address ?? addr.address, addr.landmark].filter(Boolean).join(", ")],
                ["City / state", [addr.city, addr.state].filter(Boolean).join(", ")],
                ["Expected", order.delivery_date ? formatDateTime(order.delivery_date) : null],
                ["Notes", order.order_notes],
              ]}
            />
          </Panel>
          <Panel title={(order.stores?.length ?? 0) > 1 ? "Sellers" : "Seller"}>
            <ul className="space-y-3">
              {(order.stores?.length ? order.stores : order.store ? [order.store] : []).map((s) => (
                <li key={s.id} className="text-sm">
                  <Link className="font-medium text-brand-600 hover:underline" href={`/admin/sellers/${s.id}`}>
                    {s.store_name}
                  </Link>
                  <p className="text-xs text-fg-muted">{[s.phone, s.business_address].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Payment">
            <DetailList
              items={[
                ["Method", humanize(order.payment?.paymentType)],
                ["Status", order.payment?.status ? <StatusBadge status={order.payment.status} /> : null],
                ["Amount", order.payment?.amount !== undefined ? formatPrice(order.payment.amount) : null],
                ["Reference", <span key="r" className="font-mono text-xs">{order.payment?.ref ?? "—"}</span>],
              ]}
            />
          </Panel>
        </div>
      </div>

      <OrderStatusDialog
        open={open}
        onOpenChange={setOpen}
        current={order.status}
        loading={update.isPending}
        onSubmit={(p) => update.mutate(p)}
      />
    </>
  );
}
