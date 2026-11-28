"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { seller } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime, formatPrice } from "@/lib/utils";
import type { Order } from "@/types/domain";

/** `order/store` rows: the shared `Order` type predates these field names. */
type SellerRow = Order & {
  grandTotal?: number;
  totalItems?: number;
  paymentType?: string;
  is_guest_order?: boolean;
};

const NEXT_STATUS = [
  "pending",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const TABS = [
  { value: "all", label: "All" },
  { value: "new", label: "Needs action" },
  { value: "shipped", label: "In transit" },
  { value: "delivered", label: "Delivered" },
];

export function SellerOrdersTable() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const storeId = user?.store_id ?? "";
  const [page, setPage] = React.useState(1);
  const router = useRouter();
  const [tab, setTab] = React.useState("all");

  const { data, isPending } = useQuery({
    queryKey: ["seller", "orders", storeId, { page }],
    queryFn: () => seller.orders(storeId, { page, take: 20 }),
    enabled: Boolean(storeId),
    placeholderData: keepPreviousData,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string | number; status: string }) =>
      seller.updateOrderStatus(id, status),
    onSuccess: () => {
      toast.success("Order status updated");
      void queryClient.invalidateQueries({ queryKey: ["seller", "orders"] });
    },
    onError: (e) =>
      toast.error("Could not update the order", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  // The endpoint returns every status, so narrow the page client-side.
  const rows = (data?.items ?? []).filter((o) => {
    const s = String(o.status).toLowerCase();
    if (tab === "all") return true;
    if (tab === "new") return s === "pending" || s === "confirmed" || s === "processing";
    if (tab === "shipped") return s === "shipped" || s === "out_for_delivery" || s === "packed";
    return s === "delivered" || s === "completed";
  });

  const columns: Column<Order>[] = [
    {
      key: "reference",
      header: "Order",
      cell: (o) => (
        <span className="font-medium">{o.reference ?? o.order_id ?? `#${o.id}`}</span>
      ),
    },
    {
      key: "date",
      header: "Placed",
      cell: (o) => <span className="text-fg-muted">{formatDateTime(o.createdAt)}</span>,
    },
    {
      key: "items",
      header: "Items",
      cell: (o) => (o as SellerRow).totalItems ?? ((o.items ?? o.orderItems ?? []).length || "—"),
    },
    {
      key: "total",
      header: "Total",
      cell: (o) => (
        <span className="font-semibold">{formatPrice((o as SellerRow).grandTotal ?? o.total_amount)}</span>
      ),
    },
    {
      key: "payment",
      header: "Payment",
      cell: (o) => (
        <span className="text-fg-muted">
          {String((o as SellerRow).paymentType ?? o.payment_method ?? "—").replace(/-/g, " ")}
          {(o as SellerRow).is_guest_order ? " · guest" : ""}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (o) => <OrderStatusBadge status={String(o.status)} />,
    },
    {
      key: "update",
      header: "Update",
      cell: (o) => (
        <Select
          onClick={(e) => e.stopPropagation()}
          className="h-8 w-40 text-xs"
          value=""
          aria-label={`Change status of order ${o.id}`}
          onChange={(e) => {
            if (e.target.value) updateStatus.mutate({ id: o.id, status: e.target.value });
          }}
        >
          <option value="" hidden>
            Change to…
          </option>
          {NEXT_STATUS.filter((s) => s !== String(o.status).toLowerCase()).map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
            </option>
          ))}
        </Select>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Orders"
        description={data ? `${data.totalItems.toLocaleString("en-NG")} orders` : undefined}
      />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(o) => String(o.id)}
        loading={isPending}
        onRowClick={(o) => router.push(`/seller/orders/${o.order_id ?? o.id}?id=${o.id}`)}
        emptyTitle="No orders in this view"
        emptyDescription="Orders placed against your store will appear here."
      />

      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}
