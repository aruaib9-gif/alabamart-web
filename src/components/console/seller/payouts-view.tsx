"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2, Clock, Loader2, PiggyBank, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { StatCard } from "@/components/console/stat-card";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { onboarding, seller } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate, formatPrice } from "@/lib/utils";

/** A row from `settlements/history/{storeId}`. */
interface SettlementRow {
  id: string;
  paid: number;
  balance: number;
  status: string;
  payment_type?: string;
  remark?: string | null;
  createdAt: string;
}

const STATUS_TONE: Record<string, React.ComponentProps<typeof Badge>["variant"]> = {
  success: "success",
  pending: "warning",
  requested: "info",
};

const METHOD: Record<string, string> = {
  bank_transfer: "Bank transfer",
  online: "Online",
  cash_in_hand: "Cash",
};

export function PayoutsView() {
  const { user } = useAuth();
  const storeId = user?.store_id ?? "";

  const summary = useQuery({
    queryKey: ["seller", "settlement-summary", storeId],
    queryFn: () => seller.settlementSummary(storeId),
    enabled: Boolean(storeId),
  });

  const history = useQuery({
    queryKey: ["seller", "settlement-history", storeId],
    queryFn: () => seller.settlementHistory(storeId, { page: 1, take: 50 }),
    enabled: Boolean(storeId),
  });

  const s = summary.data;
  const rows = (history.data?.items ?? []) as unknown as SettlementRow[];

  const columns: Column<SettlementRow>[] = [
    { key: "date", header: "Date", cell: (r) => formatDate(r.createdAt) },
    { key: "paid", header: "Amount", cell: (r) => <span className="font-semibold">{formatPrice(r.paid)}</span> },
    { key: "method", header: "Method", cell: (r) => METHOD[r.payment_type ?? ""] ?? r.payment_type ?? "—" },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={STATUS_TONE[r.status] ?? "neutral"} size="md">
          {r.status === "success" ? "Paid" : r.status.replace(/^\w/, (c) => c.toUpperCase())}
        </Badge>
      ),
    },
    { key: "note", header: "Note", cell: (r) => <span className="text-fg-muted">{r.remark || "—"}</span> },
  ];

  const tile = (label: string, value: number | null | undefined, icon: typeof Banknote, hint?: string) => (
    <StatCard
      label={label}
      value={formatPrice(value ?? 0)}
      icon={icon}
      hint={hint}
      loading={summary.isPending}
      error={summary.isError}
    />
  );

  return (
    <>
      <PageHeader title="Payouts" description="What you've earned, what's been paid out, and where we send it." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tile("Due to you", s?.amountToSettle, Wallet, "Earned, not yet paid out")}
        {tile("Order value", s?.totalOrderPrice, Banknote)}
        {tile("Paid to you", s?.totalSettledPrice, PiggyBank)}
        {tile("Requested", s?.settlementPending, Clock, "Payouts in progress")}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card>
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-fg">Payout history</h2>
          </div>
          <CardContent>
            <DataTable
              columns={columns}
              rows={rows}
              rowKey={(r, i) => String(r.id ?? i)}
              loading={history.isPending}
              emptyTitle="No payouts yet"
              emptyDescription="Each payout we send you will be listed here."
            />
          </CardContent>
        </Card>
        <PayoutAccount />
      </div>
    </>
  );
}

/**
 * Where settlements are paid. The account name is confirmed with the bank
 * before saving, so a typo in the number cannot send money to a stranger.
 */
function PayoutAccount() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState(false);
  const [bank, setBank] = React.useState("");
  const [number, setNumber] = React.useState("");

  const account = useQuery({ queryKey: ["seller", "payout-account"], queryFn: seller.payoutAccount });
  const banks = useQuery({ queryKey: ["onboarding", "banks"], queryFn: onboarding.banks, staleTime: Infinity, enabled: editing });

  const debounced = useDebounce(number, 400);
  const resolve = useQuery({
    queryKey: ["onboarding", "resolve", bank, debounced],
    queryFn: () => onboarding.resolveAccount(debounced, bank),
    enabled: editing && !!bank && debounced.length === 10,
    retry: false,
    staleTime: Infinity,
  });

  const save = useMutation({
    mutationFn: () =>
      seller.updatePayoutAccount({ account_name_or_code: resolve.data!.account_name, account_number: number }),
    onSuccess: () => {
      toast.success("Payout account updated");
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["seller", "payout-account"] });
    },
    onError: (e) => toast.error("Could not update your payout account", { description: e instanceof Error ? e.message : undefined }),
  });

  const current = account.data;
  const hasAccount = Boolean(current?.account_number);

  return (
    <Card className="self-start">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-bold text-fg">Payout account</h2>
        {!editing && !account.isPending && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            {hasAccount ? "Change" : "Add account"}
          </Button>
        )}
      </div>
      <CardContent>
        {account.isPending ? (
          <Loader2 className="size-5 animate-spin text-fg-muted" />
        ) : !editing ? (
          hasAccount ? (
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-fg-muted">Account name</dt>
                <dd className="font-semibold text-fg">{current?.account_name_or_code}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">Account number</dt>
                <dd className="font-mono text-fg">
                  ••••••{String(current?.account_number).slice(-4)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-fg-muted">
              {account.isError ? "We couldn't load your payout account." : "Add the account we should pay your earnings into."}
            </p>
          )
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (resolve.data) save.mutate();
            }}
          >
            <Field label="Bank" required htmlFor="po-bank">
              <Select id="po-bank" value={bank} onChange={(e) => setBank(e.target.value)}>
                <option value="">{banks.isPending ? "Loading banks…" : "Choose your bank"}</option>
                {(banks.data ?? [])
                  .filter((b) => b.active !== false)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((b) => (
                    <option key={`${b.code}-${b.name}`} value={b.code}>
                      {b.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Account number" required htmlFor="po-num">
              <Input id="po-num" inputMode="numeric" maxLength={10} value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <div className="min-h-10 text-sm" aria-live="polite">
              {resolve.isFetching ? (
                <span className="inline-flex items-center gap-2 text-fg-muted">
                  <Loader2 className="size-4 animate-spin" /> Checking with the bank…
                </span>
              ) : resolve.data ? (
                <span className="inline-flex items-center gap-2 font-semibold text-fg">
                  <CheckCircle2 className="size-4 text-(--color-success)" /> {resolve.data.account_name}
                </span>
              ) : resolve.isError ? (
                <span className="text-(--color-danger)">No account found. Check the bank and number.</span>
              ) : null}
            </div>
            <p className="text-xs text-fg-muted">
              The account must be in your name or your business&apos;s name.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!resolve.data} loading={save.isPending}>
                Save account
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
