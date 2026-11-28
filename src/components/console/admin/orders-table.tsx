"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { DateInput } from "@/components/ui/date-input";
import { Pagination } from "@/components/ui/pagination";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/utils";
import type { AdminOrder } from "@/types/admin";
import {
  ErrorNotice,
  ORDER_STATUSES,
  SearchBox,
  Toolbar,
  humanize,
  orderCustomer,
  usePagedSlice,
} from "./shared";

const PAGE_SIZE = 20;

/**
 * Every marketplace order, registered and guest.
 *
 * `order/getall` ignores paging and filters and returns the full list, so
 * search, status, date and paging all happen here on the loaded rows.
 */
export function AdminOrdersTable() {
  const router = useRouter();
  const [status, setStatus] = React.useState("");
  const [kind, setKind] = React.useState<"" | "registered" | "guest">("");
  const [search, setSearch] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const debounced = useDebounce(search, 250);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "orders", "all"],
    queryFn: () => admin.orders(),
  });

  const filtered = React.useMemo(() => {
    const q = debounced.trim().toLowerCase();
    const fromTs = from ? new Date(from).getTime() : null;
    const toTs = to ? new Date(to).getTime() + 86_400_000 : null;
    return (data ?? []).filter((o) => {
      if (status && String(o.status).toLowerCase() !== status) return false;
      if (kind === "guest" && !o.is_guest_order) return false;
      if (kind === "registered" && o.is_guest_order) return false;
      const ts = new Date(o.createdAt).getTime();
      if (fromTs !== null && ts < fromTs) return false;
      if (toTs !== null && ts >= toTs) return false;
      if (!q) return true;
      const c = orderCustomer(o);
      return [o.order_id, o.id, c.name, c.email, o.storeDetails?.store_name, o.payment_reference]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [data, status, kind, debounced, from, to]);

  const paged = usePagedSlice(filtered, PAGE_SIZE, `${status}|${kind}|${debounced}|${from}|${to}`);

  const columns: Column<AdminOrder>[] = [
    {
      key: "ref",
      header: "Order",
      cell: (o) => (
        <span className="block">
          <span className="block font-medium">#{o.order_id}</span>
          {o.is_guest_order && (
            <Badge variant="outline" className="mt-0.5">
              Guest
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (o) => {
        const c = orderCustomer(o);
        return (
          <span className="block min-w-0">
            <span className="block truncate">{c.name}</span>
            {c.email && <span className="block truncate text-xs text-fg-muted">{c.email}</span>}
          </span>
        );
      },
    },
    {
      key: "store",
      header: "Store",
      cell: (o) => <span className="text-fg-muted">{o.storeDetails?.store_name ?? "—"}</span>,
    },
    {
      key: "date",
      header: "Placed",
      cell: (o) => <span className="text-fg-muted">{formatDateTime(o.createdAt)}</span>,
    },
    {
      key: "total",
      header: "Total",
      className: "text-right",
      cell: (o) => <span className="font-semibold">{formatPrice(o.grandTotal ?? o.total)}</span>,
    },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];

  const counts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const o of data ?? []) {
      const s = String(o.status).toLowerCase();
      m.set(s, (m.get(s) ?? 0) + 1);
    }
    return m;
  }, [data]);

  return (
    <>
      <PageHeader
        title="Orders"
        description={
          data
            ? `${formatNumber(filtered.length)} of ${formatNumber(data.length)} orders`
            : "Every order across the marketplace."
        }
      />

      <Toolbar>
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="Order ID, customer, store or reference"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-48"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
              {counts.get(s) ? ` (${counts.get(s)})` : ""}
            </option>
          ))}
        </Select>
        <Select
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
          className="w-44"
          aria-label="Filter by buyer type"
        >
          <option value="">All buyers</option>
          <option value="registered">Registered buyers</option>
          <option value="guest">Guest checkouts</option>
        </Select>
        <div className="flex items-center gap-2">
          <DateInput
            value={from}
            onChange={setFrom}
            max={to || undefined}
            placeholder="From"
            className="w-40"
            aria-label="Placed from"
          />
          <span className="text-sm text-fg-muted">to</span>
          <DateInput
            value={to}
            onChange={setTo}
            min={from || undefined}
            placeholder="To"
            className="w-40"
            aria-label="Placed until"
          />
        </div>
      </Toolbar>

      {error ? (
        <ErrorNotice error={error} title="Could not load orders" />
      ) : (
        <DataTable
          columns={columns}
          rows={paged.items}
          rowKey={(o) => o.id}
          loading={isPending}
          onRowClick={(o) => router.push(`/admin/orders/${o.order_id}?id=${o.id}`)}
          emptyTitle="No orders match"
          emptyDescription="Try clearing a filter."
        />
      )}

      {paged.totalPages > 1 && (
        <Pagination
          page={paged.page}
          totalPages={paged.totalPages}
          onChange={paged.setPage}
          className="mt-6"
        />
      )}
    </>
  );
}
