"use client";

import * as React from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Banknote, Clock, Receipt, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/console/console-shell";
import { StatCard } from "@/components/console/stat-card";
import { DataTable, type Column } from "@/components/console/data-table";
import { Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { admin } from "@/lib/api";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/utils";
import type { ManualSettlementAudit, SettlementRecord } from "@/types/admin";
import { SETTLEMENT_COLUMNS } from "./seller-detail";
import { ErrorNotice, SegmentedTabs, StatusBadge, Toolbar, humanize } from "./shared";

/**
 * Seller payouts across the marketplace: what is owed, what has been paid,
 * and the Paystack split totals. Individual payouts are recorded from a
 * seller's page.
 */
export function AdminSettlementsView() {
  const [tab, setTab] = React.useState<"history" | "splits">("history");
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState("");

  const summary = useQuery({
    queryKey: ["admin", "settlement-summary", "all"],
    queryFn: () => admin.settlementSummary(),
  });
  const history = useQuery({
    queryKey: ["admin", "settlement-history", "all", { page, status }],
    queryFn: () => admin.settlementHistory(undefined, { page, take: 20, status: status || undefined }),
    placeholderData: keepPreviousData,
    enabled: tab === "history",
  });
  const splits = useQuery({
    queryKey: ["admin", "payment-splits"],
    queryFn: () => admin.paymentSplits({ take: 50 }),
    enabled: tab === "splits",
  });

  const s = summary.data;
  const columns: Column<SettlementRecord>[] = [
    {
      key: "store",
      header: "Store",
      cell: (r) => (
        <Link href={`/admin/sellers/${r.storeId}`} className="font-medium text-brand-600 hover:underline">
          {r.storeDetails?.store_name ?? `Store #${r.storeId}`}
        </Link>
      ),
    },
    ...SETTLEMENT_COLUMNS,
  ];

  const splitRows = splits.data?.splits ?? [];
  const splitField = (r: Record<string, unknown>, ...keys: string[]) => {
    for (const k of keys) if (r[k] !== undefined && r[k] !== null && r[k] !== "") return r[k];
    return undefined;
  };
  const splitCols: Column<Record<string, unknown>>[] = [
    { key: "ref", header: "Reference", cell: (r) => <span className="font-mono text-xs">{String(splitField(r, "reference", "transaction_reference", "id") ?? "—")}</span> },
    { key: "store", header: "Store", cell: (r) => String(splitField(r, "store_name", "storeName", "store_id") ?? "—") },
    { key: "gross", header: "Gross", cell: (r) => formatPrice(Number(splitField(r, "amount", "total_amount")) || 0) },
    { key: "admin", header: "Platform", cell: (r) => formatPrice(Number(splitField(r, "admin_amount", "commission")) || 0) },
    { key: "seller", header: "Seller", cell: (r) => formatPrice(Number(splitField(r, "seller_amount", "subaccount_amount")) || 0) },
    { key: "date", header: "Date", cell: (r) => formatDateTime(String(splitField(r, "createdAt", "created_at") ?? "")) },
  ];

  return (
    <>
      <PageHeader
        title="Settlements"
        description="What sellers are owed and what has been paid out. Record a payout from the seller's page."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Due to sellers" value={formatPrice(s?.amountToSettle ?? 0)} icon={Banknote} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Order value" value={formatPrice(s?.totalOrderPrice ?? 0)} icon={TrendingUp} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Settled" value={formatPrice(s?.totalSettledPrice ?? 0)} icon={Receipt} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Requested, unpaid" value={formatPrice(s?.settlementPending ?? 0)} icon={Clock} loading={summary.isPending} error={summary.isError} />
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "history", label: "Payout history" },
          { value: "splits", label: "Paystack splits" },
        ]}
      />

      {tab === "history" ? (
        <>
          <Toolbar>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-48"
              aria-label="Filter by status"
            >
              <option value="">All settlements</option>
              <option value="pending">Pending</option>
              <option value="requested">Requested</option>
              <option value="success">Completed</option>
            </Select>
          </Toolbar>
          {history.error ? (
            <ErrorNotice error={history.error} title="Could not load settlements" />
          ) : (
            <DataTable
              columns={columns}
              rows={history.data?.items ?? []}
              rowKey={(r) => r.id}
              loading={history.isPending}
              emptyTitle="No settlements recorded"
            />
          )}
          {history.data && history.data.totalPages > 1 && (
            <Pagination page={page} totalPages={history.data.totalPages} onChange={setPage} className="mt-6" />
          )}
        </>
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <StatCard label="Platform earnings" value={formatPrice(splits.data?.summary.total_admin_earnings ?? 0)} icon={TrendingUp} loading={splits.isPending} error={splits.isError} />
            <StatCard label="Paid to sellers" value={formatPrice(splits.data?.summary.total_seller_payouts ?? 0)} icon={Banknote} loading={splits.isPending} error={splits.isError} />
            <StatCard label="Split transactions" value={formatNumber(splits.data?.summary.total_transactions ?? 0)} icon={Receipt} loading={splits.isPending} error={splits.isError} />
          </div>
          {splits.error ? (
            <ErrorNotice error={splits.error} />
          ) : (
            <DataTable
              columns={splitCols}
              rows={splitRows}
              rowKey={(r, i) => String(r.id ?? i)}
              loading={splits.isPending}
              emptyTitle="No split payments yet"
              emptyDescription="Orders paid through a seller's approved Paystack subaccount appear here."
            />
          )}
        </>
      )}
    </>
  );
}

const AUDIT_CATEGORY: Record<string, string> = {
  manual_seller_payout: "Manual payout",
  unassigned_company_collection: "Unassigned",
  legacy_review: "Legacy review",
};

/**
 * Payments that landed in the company account instead of being split —
 * usually because the seller had no active Paystack subaccount — and so need
 * paying out by hand.
 */
export function AdminSettlementAudit() {
  const [page, setPage] = React.useState(1);
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "settlement-audit", page],
    queryFn: () => admin.manualSettlementAudit({ page, take: 20 }),
    placeholderData: keepPreviousData,
  });

  const audit: ManualSettlementAudit | undefined = data?.data;
  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? meta?.pageCount ?? 1;
  type Rec = ManualSettlementAudit["records"][number];

  const columns: Column<Rec>[] = [
    {
      key: "order",
      header: "Order",
      cell: (r) => (
        <span className="block">
          <span className="block font-medium">#{r.order_id}</span>
          <span className="block text-xs text-fg-muted">{formatDateTime(r.createdAt)}</span>
        </span>
      ),
    },
    {
      key: "buyer",
      header: "Buyer",
      cell: (r) => (
        <span className="block min-w-0">
          <span className="block truncate">{r.buyer?.name ?? "—"}</span>
          <span className="block truncate text-xs text-fg-muted">{r.is_guest_order ? "Guest" : r.buyer?.email}</span>
        </span>
      ),
    },
    {
      key: "store",
      header: "Store",
      cell: (r) =>
        r.store?.id ? (
          <Link href={`/admin/sellers/${r.store.id}`} className="text-brand-600 hover:underline">
            {r.store.store_name ?? `#${r.store.id}`}
          </Link>
        ) : (
          <span className="text-fg-muted">Unassigned</span>
        ),
    },
    { key: "amount", header: "Collected", cell: (r) => <span className="font-semibold">{formatPrice(r.payment?.amount ?? r.grandTotal)}</span> },
    {
      key: "owed",
      header: "Owed to seller",
      cell: (r) => {
        const est = r.audit?.settlement_estimate;
        return est?.seller_amount !== undefined ? (
          <span className="block">
            <span className="block font-semibold">{formatPrice(est.seller_amount)}</span>
            <span className="block text-xs text-fg-muted">
              {est.seller_percentage}% · platform {formatPrice(est.company_amount ?? 0)}
            </span>
          </span>
        ) : (
          "—"
        );
      },
    },
    {
      key: "category",
      header: "Reason",
      cell: (r) => (
        <span className="block max-w-xs">
          <span className="block font-medium">{AUDIT_CATEGORY[r.audit?.category ?? ""] ?? humanize(r.audit?.category)}</span>
          <span className="line-clamp-2 text-xs text-fg-muted">{r.audit?.reason}</span>
        </span>
      ),
    },
    { key: "status", header: "Order", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  const sum = audit?.summary;
  return (
    <>
      <PageHeader
        title="Settlement audit"
        description="Payments collected into the company account that must be paid to sellers by hand."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Records" value={formatNumber(sum?.total_records ?? 0)} icon={Receipt} loading={isPending} error={!!error} />
        <StatCard label="Collected" value={formatPrice(sum?.total_order_amount ?? 0)} icon={TrendingUp} loading={isPending} error={!!error} />
        <StatCard
          label="To pay sellers manually"
          value={formatPrice(sum?.total_manual_payout_amount ?? 0)}
          hint={sum ? `${formatNumber(sum.manual_payout_count)} payouts` : undefined}
          icon={Banknote}
          loading={isPending}
          error={!!error}
        />
        <StatCard
          label="Needs review"
          value={formatNumber((sum?.unassigned_company_collection_count ?? 0) + (sum?.legacy_review_count ?? 0))}
          hint={sum ? `${sum.unassigned_company_collection_count} unassigned · ${sum.legacy_review_count} legacy` : undefined}
          icon={Clock}
          loading={isPending}
          error={!!error}
        />
      </div>
      {error ? (
        <ErrorNotice error={error} title="Could not load the audit" />
      ) : (
        <DataTable
          columns={columns}
          rows={audit?.records ?? []}
          rowKey={(r) => r.id}
          loading={isPending}
          emptyTitle="Nothing to settle manually"
        />
      )}
      {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={setPage} className="mt-6" />}
    </>
  );
}
