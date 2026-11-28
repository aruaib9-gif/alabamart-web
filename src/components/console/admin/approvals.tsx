"use client";

import * as React from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate, formatDateTime, formatNumber, formatPrice } from "@/lib/utils";
import type { BoostRequest, Subaccount } from "@/types/admin";
import {
  DecisionDialog,
  DetailList,
  ErrorNotice,
  SearchBox,
  StatusBadge,
  Toolbar,
  toastError,
} from "./shared";

function DecisionButtons({
  status,
  onDecide,
  label,
}: {
  status: string;
  onDecide: (d: "approved" | "rejected") => void;
  label: string;
}) {
  const s = status.toLowerCase();
  return (
    <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
      {s !== "approved" && s !== "active" && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-(--color-success)"
          aria-label={`Approve ${label}`}
          onClick={() => onDecide("approved")}
        >
          <Check className="size-4" />
        </Button>
      )}
      {s !== "rejected" && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-(--color-danger)"
          aria-label={`Reject ${label}`}
          onClick={() => onDecide("rejected")}
        >
          <X className="size-4" />
        </Button>
      )}
    </div>
  );
}

// ─────────────────────────────── Boost requests ──────────────────────────────

const PLAN_TIER: Record<number, string> = { 1: "Platinum", 2: "Gold", 3: "Silver", 4: "Discounted deals" };

export function AdminBoostApprovals() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState("pending");
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);
  const [viewing, setViewing] = React.useState<BoostRequest | null>(null);
  const [decision, setDecision] = React.useState<{ row: BoostRequest; d: "approved" | "rejected" } | null>(null);
  const [priorities, setPriorities] = React.useState<Record<string, string>>({});

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "boosts", { page, status, search: debounced }],
    queryFn: () => admin.boostRequests({ page, take: 10, status, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "boosts"] });

  const review = useMutation({
    mutationFn: (p: { id: number; status: "approved" | "rejected"; remarks?: string }) => admin.reviewBoost(p),
    onSuccess: (_d, v) => {
      toast.success(v.status === "approved" ? "Boost approved — products are now featured" : "Boost rejected");
      setDecision(null);
      setViewing(null);
      invalidate();
    },
    onError: toastError("Could not review the boost"),
  });

  const prioritise = useMutation({
    mutationFn: (p: { id: number; priority: number }) => admin.setBoostPriority(p),
    onSuccess: (_d, v) => {
      toast.success("Priority updated");
      setPriorities((p) => {
        const n = { ...p };
        delete n[String(v.id)];
        return n;
      });
      invalidate();
    },
    onError: toastError("Could not update the priority"),
  });

  const columns: Column<BoostRequest>[] = [
    {
      key: "seller",
      header: "Seller",
      cell: (b) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium">{b.seller?.name ?? `Seller #${b.seller_id}`}</span>
          <span className="block truncate text-xs text-fg-muted">{b.seller?.email}</span>
        </span>
      ),
    },
    {
      key: "plan",
      header: "Plan",
      cell: (b) => (
        <span className="block">
          <span className="block">{b.plan?.name ?? `Plan #${b.plan_id}`}</span>
          {b.plan?.featured_position ? (
            <span className="text-xs text-fg-muted">{PLAN_TIER[b.plan.featured_position] ?? ""} section</span>
          ) : null}
        </span>
      ),
    },
    { key: "products", header: "Products", cell: (b) => b.products?.length ?? b.product_ids?.length ?? 0 },
    { key: "days", header: "Days", cell: (b) => b.days },
    { key: "amount", header: "Amount", cell: (b) => <span className="font-semibold">{formatPrice(Number(b.total_amount))}</span> },
    { key: "date", header: "Requested", cell: (b) => <span className="text-fg-muted">{formatDate(b.requested_at ?? b.createdAt)}</span> },
    {
      key: "priority",
      header: "Priority",
      cell: (b) => {
        const draft = priorities[b.id];
        const dirty = draft !== undefined && Number(draft) !== Number(b.boost_priority);
        return (
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <Input
              type="number"
              min={0}
              className="h-8 w-16 text-xs"
              aria-label="Boost priority"
              value={draft ?? String(b.boost_priority ?? 0)}
              onChange={(e) => setPriorities((p) => ({ ...p, [b.id]: e.target.value }))}
            />
            {dirty && (
              <Button
                size="sm"
                variant="subtle"
                loading={prioritise.isPending && prioritise.variables?.id === Number(b.id)}
                onClick={() => prioritise.mutate({ id: Number(b.id), priority: Number(draft) })}
              >
                Save
              </Button>
            )}
          </div>
        );
      },
    },
    { key: "status", header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (b) =>
        b.status === "pending" ? (
          <DecisionButtons status={b.status} label="boost" onDecide={(d) => setDecision({ row: b, d })} />
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Boost approvals"
        description={
          data
            ? `${formatNumber(data.totalItems)} ${status === "all" ? "" : status} requests. Higher priority shows first in its section.`
            : "Paid requests from sellers to feature products on the home page."
        }
      />
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search seller"
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-44"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="expired">Expired</option>
        </Select>
      </Toolbar>
      {error ? (
        <ErrorNotice error={error} title="Could not load boost requests" />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(b) => b.id}
          loading={isPending}
          onRowClick={setViewing}
          emptyTitle={`No ${status === "all" ? "" : status} boost requests`}
        />
      )}
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        {viewing && (
          <DialogContent title={`Boost request #${viewing.id}`} className="max-w-2xl">
            <div className="space-y-4">
              <DetailList
                columns={2}
                items={[
                  ["Seller", viewing.seller?.name],
                  ["Contact", [viewing.seller?.email, viewing.seller?.phone].filter(Boolean).join(" · ")],
                  ["Plan", viewing.plan?.name],
                  ["Plan limits", viewing.plan ? `${viewing.plan.min_products}–${viewing.plan.max_products} products, ${viewing.plan.duration_days} days` : null],
                  ["Duration", `${viewing.days} days`],
                  ["Amount", formatPrice(Number(viewing.total_amount))],
                  ["Requested", formatDateTime(viewing.requested_at ?? viewing.createdAt)],
                  ["Status", <StatusBadge key="s" status={viewing.status} />],
                  ["Approved", viewing.approved_at ? formatDateTime(viewing.approved_at) : null],
                  ["Remarks", viewing.remarks],
                ]}
              />
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-fg-muted">
                  Products ({viewing.products?.length ?? 0})
                </p>
                <ul className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
                  {(viewing.products ?? []).map((p) => (
                    <li key={p.id} className="flex items-center gap-2 rounded-md border border-line p-2">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- product hosts vary
                        <img src={p.image} alt="" className="size-10 shrink-0 rounded bg-white object-contain" />
                      ) : null}
                      <span className="min-w-0">
                        <span className="line-clamp-1 text-sm">{p.name}</span>
                        {p.price !== undefined && <span className="text-xs text-fg-muted">{formatPrice(p.price)}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {viewing.status === "pending" && (
              <DialogFooter>
                <Button variant="danger" onClick={() => setDecision({ row: viewing, d: "rejected" })}>
                  Reject
                </Button>
                <Button onClick={() => setDecision({ row: viewing, d: "approved" })}>Approve</Button>
              </DialogFooter>
            )}
          </DialogContent>
        )}
      </Dialog>

      <DecisionDialog
        open={!!decision}
        onOpenChange={(o) => !o && setDecision(null)}
        subject="this boost"
        decision={decision?.d ?? "approved"}
        remarkRequired={decision?.d === "rejected"}
        remarkLabel="Remarks"
        loading={review.isPending}
        onSubmit={(remarks) =>
          decision && review.mutate({ id: Number(decision.row.id), status: decision.d, remarks: remarks || undefined })
        }
      />
    </>
  );
}

// ───────────────────────────── Paystack subaccounts ──────────────────────────

export function AdminSubaccountApprovals() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [decision, setDecision] = React.useState<{ row: Subaccount; d: "approved" | "rejected" } | null>(null);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "subaccounts", { page }],
    queryFn: () => admin.subaccountsPending({ page, take: 20 }),
    placeholderData: keepPreviousData,
  });

  const act = useMutation({
    mutationFn: ({ id, d, reason }: { id: string; d: "approved" | "rejected"; reason: string }) =>
      d === "approved" ? admin.approveSubaccount(id) : admin.rejectSubaccount(id, reason),
    onSuccess: (_r, v) => {
      toast.success(v.d === "approved" ? "Subaccount approved — split payments are now active" : "Subaccount rejected");
      setDecision(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "subaccounts"] });
    },
    onError: toastError("Could not update the subaccount"),
  });

  const columns: Column<Subaccount>[] = [
    {
      key: "business",
      header: "Store",
      cell: (s) => (
        <Link href={`/admin/sellers/${s.store_id}`} className="block min-w-0 hover:underline">
          <span className="block truncate font-medium">{s.business_name}</span>
          <span className="block truncate text-xs text-fg-muted">{s.primary_contact_name}</span>
        </Link>
      ),
    },
    {
      key: "account",
      header: "Settlement account",
      cell: (s) => (
        <span className="block">
          <span className="block">{s.settlement_account_name ?? "—"}</span>
          <span className="block font-mono text-xs text-fg-muted">
            {s.settlement_account_number} · bank {s.settlement_bank}
          </span>
        </span>
      ),
    },
    { key: "split", header: "Seller share", cell: (s) => (s.percentage_charge ? `${Number(s.percentage_charge)}%` : "—") },
    { key: "code", header: "Code", cell: (s) => <span className="font-mono text-xs">{s.subaccount_code ?? "—"}</span> },
    { key: "date", header: "Submitted", cell: (s) => <span className="text-fg-muted">{formatDate(s.createdAt)}</span> },
    { key: "status", header: "Approval", cell: (s) => <StatusBadge status={s.admin_approval_status} /> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (s) => (
        <DecisionButtons
          status={s.admin_approval_status}
          label={s.business_name}
          onDecide={(d) => setDecision({ row: s, d })}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Subaccount approvals"
        description={
          data
            ? `${formatNumber(data.totalItems)} payout accounts awaiting review. Approved accounts receive their share automatically at checkout.`
            : "Seller bank accounts for Paystack split payments."
        }
      />
      {error ? (
        <ErrorNotice error={error} title="Could not load subaccounts" />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(s) => s.id}
          loading={isPending}
          emptyTitle="No subaccounts awaiting approval"
          emptyDescription="Sellers who add payout details appear here."
        />
      )}
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
      <DecisionDialog
        open={!!decision}
        onOpenChange={(o) => !o && setDecision(null)}
        subject={decision?.row.business_name ?? "subaccount"}
        decision={decision?.d ?? "approved"}
        remarkRequired={decision?.d === "rejected"}
        remarkLabel="Reason"
        loading={act.isPending}
        onSubmit={(reason) => decision && act.mutate({ id: decision.row.id, d: decision.d, reason })}
      />
    </>
  );
}
