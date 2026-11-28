"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Banknote, Check, ExternalLink, Mail, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/console/data-table";
import { StatCard } from "@/components/console/stat-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin } from "@/lib/api";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils";
import { productImage } from "@/lib/utils/product";
import type { AdminOrder, SettlementRecord } from "@/types/admin";
import type { ProductSummary } from "@/types/domain";
import { RequestDocumentsDialog } from "./seller-requests";
import {
  BackLink,
  ConfirmDialog,
  DecisionDialog,
  DetailList,
  DocLink,
  ErrorNotice,
  Panel,
  SegmentedTabs,
  StatusBadge,
  humanize,
  orderCustomer,
  toastError,
} from "./shared";

type Tab = "profile" | "products" | "orders" | "settlements";

/**
 * One store. For a pending application this is the KYC review screen; for an
 * approved store it is the account page with catalogue, orders and payouts.
 */
export function AdminSellerDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [tab, setTab] = React.useState<Tab>("profile");
  const [decision, setDecision] = React.useState<"approved" | "rejected" | null>(null);
  const [docsOpen, setDocsOpen] = React.useState(false);
  const [deactivateOpen, setDeactivateOpen] = React.useState(false);

  const { data: store, isPending, error } = useQuery({
    queryKey: ["admin", "store", id],
    queryFn: () => admin.storeDetails(id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "store", id] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "stores"] });
  };

  const decide = useMutation({
    mutationFn: ({ status, remark }: { status: string; remark: string }) =>
      admin.setStoreStatus(id, status, remark),
    onSuccess: (_d, v) => {
      toast.success(v.status === "approved" ? "Store approved" : "Store rejected");
      setDecision(null);
      invalidate();
    },
    onError: toastError("Could not update the store"),
  });

  const requestDocs = useMutation({
    mutationFn: (subject: string) => admin.requestStoreDocuments(id, subject),
    onSuccess: () => {
      toast.success("Request sent");
      setDocsOpen(false);
    },
    onError: toastError("Could not send the request"),
  });

  const deactivate = useMutation({
    mutationFn: () => admin.deactivateStore(id),
    onSuccess: () => {
      toast.success("Store deactivated");
      setDeactivateOpen(false);
      invalidate();
      router.push("/admin/sellers");
    },
    onError: toastError("Could not deactivate the store"),
  });

  if (isPending) return <Skeleton className="h-96 w-full" />;
  if (error || !store)
    return (
      <>
        <BackLink href="/admin/sellers">Sellers & stores</BackLink>
        <ErrorNotice error={error} title="Could not load this store" />
      </>
    );

  const status = String(store.status ?? "pending").toLowerCase();
  const approved = status === "approved";

  return (
    <>
      <BackLink href={approved ? "/admin/sellers" : "/admin/seller-requests"}>
        {approved ? "Sellers & stores" : "Seller requests"}
      </BackLink>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {store.logo_upload ? (
            // eslint-disable-next-line @next/next/no-img-element -- seller-supplied hosts
            <img src={store.logo_upload} alt="" className="size-14 rounded-full border border-line object-cover" />
          ) : (
            <span className="size-14 rounded-full bg-surface-sunken" />
          )}
          <div>
            <h1 className="text-xl font-bold tracking-tight text-fg">{store.store_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <StatusBadge status={status} />
              <span>Store #{store.id}</span>
              {store.createdAt && <span>· applied {formatDate(store.createdAt)}</span>}
            </div>
            {store.status_remark && !approved && (
              <p className="mt-1 text-sm text-fg-muted">Remark: “{store.status_remark}”</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {store.slug && approved && (
            <Button asChild variant="outline">
              <Link href={`/store/${store.slug}`} target="_blank">
                <ExternalLink className="size-4" /> Storefront
              </Link>
            </Button>
          )}
          {!approved && (
            <Button variant="outline" onClick={() => setDocsOpen(true)}>
              <Mail className="size-4" /> Request documents
            </Button>
          )}
          {status !== "rejected" && !approved && (
            <Button variant="danger" onClick={() => setDecision("rejected")}>
              <X className="size-4" /> Reject
            </Button>
          )}
          {!approved && (
            <Button onClick={() => setDecision("approved")}>
              <Check className="size-4" /> Approve
            </Button>
          )}
          {approved && (
            <Button variant="outline" className="text-(--color-danger)" onClick={() => setDeactivateOpen(true)}>
              <Ban className="size-4" /> Deactivate
            </Button>
          )}
        </div>
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "profile", label: "Profile & KYC" },
          { value: "products", label: "Products" },
          { value: "orders", label: "Orders" },
          { value: "settlements", label: "Settlements" },
        ]}
      />

      {tab === "profile" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Owner">
            <DetailList
              columns={2}
              items={[
                ["Name", [store.first_name, store.last_name].filter(Boolean).join(" ") || store.name],
                ["Display name", store.seller_name],
                ["Email", store.email],
                ["Phone", [store.code, store.phone].filter(Boolean).join(" ")],
                ["Country", store.seller_country],
                ["Date of birth", store.dob ? formatDate(store.dob) : null],
              ]}
            />
          </Panel>
          <Panel title="Business">
            <DetailList
              columns={2}
              items={[
                ["Business types", store.business_types?.join(", ")],
                ["Address", store.business_address],
                ["Location", store.business_location],
                [
                  "Delivery time",
                  store.delivery_period !== undefined
                    ? `${store.delivery_period} day(s)${store.delivery_period_minutes ? ` ${store.delivery_period_minutes} min` : ""}`
                    : null,
                ],
                ["Refunds", store.allow_refund ? (store.auto_approve_refund ? "Allowed, auto-approved" : "Allowed") : "Not allowed"],
                ["Orders", store.order_count],
              ]}
            />
          </Panel>
          <Panel title="Identity & registration">
            <DetailList
              columns={2}
              items={[
                ["ID type", store.id_type],
                ["Issued in", store.id_issue_country],
                ["ID expiry", store.id_expiry_date ? formatDate(store.id_expiry_date) : null],
                ["ID document", <DocLink key="id" href={store.id_proof} />],
                ["TRN / TIN", store.trn_number],
                ["Trade licence", store.trade_lisc_no],
                ["TRN document", <DocLink key="trn" href={store.trn_upload} />],
              ]}
            />
          </Panel>
          <Panel
            title="Payout & plan"
            action={
              <Link href="/admin/subaccounts" className="text-sm font-medium text-brand-600 hover:underline">
                Subaccount approvals
              </Link>
            }
          >
            <DetailList
              columns={2}
              items={[
                ["Account name", store.account_name_or_code],
                ["Account number", store.account_number],
                ["Paystack subaccount", store.paystack_subaccount_code ?? "Not created"],
                ["Plan", store.subscription_plan_name ?? humanize(store.subscription_plan)],
                ["Plan price", store.subscription_price !== undefined ? formatPrice(store.subscription_price) : null],
                ["Included boosts", store.subscription_boosts],
              ]}
            />
          </Panel>
        </div>
      )}

      {tab === "products" && <StoreProducts storeId={id} />}
      {tab === "orders" && <StoreOrders storeId={id} />}
      {tab === "settlements" && <StoreSettlements storeId={id} />}

      <DecisionDialog
        open={!!decision}
        onOpenChange={(o) => !o && setDecision(null)}
        subject={store.store_name}
        decision={decision ?? "approved"}
        remarkRequired={decision === "rejected"}
        loading={decide.isPending}
        onSubmit={(remark) => decision && decide.mutate({ status: decision, remark })}
      />
      <RequestDocumentsDialog
        open={docsOpen}
        onOpenChange={setDocsOpen}
        loading={requestDocs.isPending}
        onSubmit={(m) => requestDocs.mutate(m)}
      />
      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title={`Deactivate ${store.store_name}?`}
        description="The store and its products disappear from the storefront until it is approved again."
        confirmLabel="Deactivate"
        loading={deactivate.isPending}
        onConfirm={() => deactivate.mutate()}
      />
    </>
  );
}

function StoreProducts({ storeId }: { storeId: string }) {
  const [page, setPage] = React.useState(1);
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "store-products", storeId, page],
    queryFn: () => admin.storeProducts(storeId, { page, take: 10 }),
    placeholderData: keepPreviousData,
  });
  const columns: Column<ProductSummary>[] = [
    {
      key: "product",
      header: "Product",
      cell: (p) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- product hosts vary */}
          <img src={productImage(p)} alt="" className="size-10 shrink-0 rounded-md border border-line bg-white object-contain" />
          <span className="line-clamp-2 text-sm font-medium">{p.title || p.name}</span>
        </div>
      ),
    },
    { key: "price", header: "Price", cell: (p) => formatPrice(p.retail_rate || p.price) },
    { key: "stock", header: "Stock", cell: (p) => p.unit ?? "—" },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    {
      key: "view",
      header: "",
      className: "text-right",
      cell: (p) => (
        <Button asChild variant="ghost" size="icon-sm" aria-label="View on storefront">
          <Link href={`/product/${p.slug}`} target="_blank">
            <ExternalLink className="size-4" />
          </Link>
        </Button>
      ),
    },
  ];
  if (error) return <ErrorNotice error={error} title="Could not load products" />;
  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(p) => String(p._id)}
        loading={isPending}
        emptyTitle="No products listed"
      />
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}

function StoreOrders({ storeId }: { storeId: string }) {
  const router = useRouter();
  const [page, setPage] = React.useState(1);
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "store-orders", storeId, page],
    queryFn: () => admin.storeOrders(storeId, { page, take: 10 }),
    placeholderData: keepPreviousData,
  });
  const columns: Column<AdminOrder>[] = [
    { key: "ref", header: "Order", cell: (o) => <span className="font-medium">#{o.order_id}</span> },
    { key: "customer", header: "Customer", cell: (o) => orderCustomer(o).name },
    { key: "date", header: "Placed", cell: (o) => <span className="text-fg-muted">{formatDateTime(o.createdAt)}</span> },
    { key: "total", header: "Total", cell: (o) => <span className="font-semibold">{formatPrice(o.grandTotal)}</span> },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];
  if (error) return <ErrorNotice error={error} title="Could not load orders" />;
  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(o) => o.id}
        loading={isPending}
        onRowClick={(o) =>
          router.push(o.is_guest_order ? `/admin/guest-orders/${o.id}` : `/admin/orders/${o.order_id}?id=${o.id}`)
        }
        emptyTitle="No orders yet"
      />
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}

const SETTLEMENT_STATUSES = [
  { value: "", label: "All settlements" },
  { value: "pending", label: "Pending" },
  { value: "requested", label: "Requested" },
  { value: "success", label: "Completed" },
];

export const SETTLEMENT_COLUMNS: Column<SettlementRecord>[] = [
  { key: "date", header: "Date", cell: (s) => <span className="text-fg-muted">{formatDateTime(s.createdAt)}</span> },
  { key: "paid", header: "Amount", cell: (s) => <span className="font-semibold">{formatPrice(s.paid)}</span> },
  { key: "balance", header: "Balance", cell: (s) => formatPrice(s.balance) },
  { key: "method", header: "Method", cell: (s) => humanize(s.payment_type) },
  { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
];

function StoreSettlements({ storeId }: { storeId: string }) {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState("");
  const [open, setOpen] = React.useState(false);

  const summary = useQuery({
    queryKey: ["admin", "settlement-summary", storeId],
    queryFn: () => admin.settlementSummary(storeId),
  });
  const history = useQuery({
    queryKey: ["admin", "settlement-history", storeId, { page, status }],
    queryFn: () => admin.settlementHistory(storeId, { page, take: 10, status: status || undefined }),
    placeholderData: keepPreviousData,
  });

  const s = summary.data;
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Due to seller" value={formatPrice(s?.amountToSettle ?? 0)} icon={Banknote} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Order value" value={formatPrice(s?.totalOrderPrice ?? 0)} icon={Banknote} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Settled so far" value={formatPrice(s?.totalSettledPrice ?? 0)} icon={Banknote} loading={summary.isPending} error={summary.isError} />
        <StatCard label="Awaiting payout" value={formatPrice(s?.settlementPending ?? 0)} icon={Banknote} loading={summary.isPending} error={summary.isError} />
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-48"
          aria-label="Filter settlements"
        >
          {SETTLEMENT_STATUSES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <Button onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Record settlement
        </Button>
      </div>
      {history.error ? (
        <ErrorNotice error={history.error} />
      ) : (
        <DataTable
          columns={SETTLEMENT_COLUMNS}
          rows={history.data?.items ?? []}
          rowKey={(r) => r.id}
          loading={history.isPending}
          emptyTitle="No settlements recorded"
        />
      )}
      {history.data && history.data.totalPages > 1 && (
        <Pagination page={page} totalPages={history.data.totalPages} onChange={setPage} className="mt-6" />
      )}
      <SettlementDialog
        open={open}
        onOpenChange={setOpen}
        storeId={storeId}
        due={s?.amountToSettle ?? null}
        onDone={() => {
          void queryClient.invalidateQueries({ queryKey: ["admin", "settlement-summary", storeId] });
          void queryClient.invalidateQueries({ queryKey: ["admin", "settlement-history", storeId] });
        }}
      />
    </>
  );
}

function SettlementDialog({
  open,
  onOpenChange,
  storeId,
  due,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  due: number | null;
  onDone: () => void;
}) {
  const [paid, setPaid] = React.useState("");
  const [method, setMethod] = React.useState("bank_transfer");
  const [status, setStatus] = React.useState("success");
  React.useEffect(() => {
    if (open) {
      setPaid(due ? String(due) : "");
      setMethod("bank_transfer");
      setStatus("success");
    }
  }, [open, due]);

  const create = useMutation({
    mutationFn: () =>
      admin.createSettlement({ storeId, paid: Number(paid), payment_type: method, status }),
    onSuccess: () => {
      toast.success("Settlement recorded");
      onOpenChange(false);
      onDone();
    },
    onError: toastError("Could not record the settlement"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Record a settlement"
        description={due !== null ? `${formatPrice(due)} is currently due to this seller.` : undefined}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Field label="Amount paid (₦)" required htmlFor="st-paid">
            <Input id="st-paid" type="number" min={1} step="0.01" required value={paid} onChange={(e) => setPaid(e.target.value)} />
          </Field>
          <Field label="Payment method" required htmlFor="st-method">
            <Select id="st-method" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="bank_transfer">Bank transfer</option>
              <option value="online">Online payment</option>
              <option value="cash_in_hand">Cash in hand</option>
            </Select>
          </Field>
          <Field label="Status" required htmlFor="st-status">
            <Select id="st-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="success">Completed</option>
              <option value="pending">Pending</option>
              <option value="requested">Requested</option>
            </Select>
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Record settlement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
