"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { DateInput } from "@/components/ui/date-input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { admin } from "@/lib/api";
import type { InvoicePayload } from "@/lib/api/admin";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate, formatNumber, formatPrice } from "@/lib/utils";
import type { Invoice, InvoiceItem } from "@/types/admin";
import { BackLink, ErrorNotice, Panel, SearchBox, Toolbar, toastError } from "./shared";

const FROM_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "Alaba Marketplace";
const FROM_MAIL = "info@alabamarketplace.ng";

interface Line {
  key: string;
  id?: string;
  product: string;
  title: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  delivery_charge: string;
}

const newLine = (): Line => ({
  key: Math.random().toString(36).slice(2),
  product: "",
  title: "",
  quantity: "1",
  unitPrice: "",
  discount: "",
  delivery_charge: "",
});

/** Net, VAT and total for one line — VAT applies to the net amount only. */
function lineTotals(l: Pick<Line, "quantity" | "unitPrice" | "discount" | "delivery_charge">, vat: number) {
  const net = (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0);
  const tax = (net * vat) / 100;
  const total = net + (Number(l.delivery_charge) || 0) + tax - (Number(l.discount) || 0);
  return { net, tax, total };
}

function invoiceTotal(inv: Invoice): number {
  if (inv.total_amount !== undefined && inv.total_amount !== null) return Number(inv.total_amount);
  return (inv.invoiceItemDetails ?? []).reduce((sum, i) => sum + (Number(i.total) || 0), 0);
}

export function AdminInvoices() {
  const router = useRouter();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "invoices", { page, search: debounced }],
    queryFn: () => admin.invoices({ page, take: 20, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });

  const columns: Column<Invoice>[] = [
    { key: "id", header: "Invoice", cell: (i) => <span className="font-medium">{i.invoice_id ?? `#${i.id}`}</span> },
    {
      key: "to",
      header: "Billed to",
      cell: (i) => (
        <span className="block min-w-0">
          <span className="block truncate">{i.to_name}</span>
          <span className="block truncate text-xs text-fg-muted">{i.to_mail}</span>
        </span>
      ),
    },
    { key: "issued", header: "Issued", cell: (i) => <span className="text-fg-muted">{i.issue_date ? formatDate(i.issue_date) : "—"}</span> },
    { key: "due", header: "Due", cell: (i) => <span className="text-fg-muted">{i.due_date ? formatDate(i.due_date) : "—"}</span> },
    { key: "total", header: "Total", className: "text-right", cell: (i) => <span className="font-semibold">{formatPrice(invoiceTotal(i))}</span> },
    {
      key: "edit",
      header: "",
      className: "text-right",
      cell: (i) => (
        <Button asChild variant="ghost" size="icon-sm" aria-label="Edit invoice" onClick={(e) => e.stopPropagation()}>
          <Link href={`/admin/invoices/${i.id}/edit`}>
            <Pencil className="size-4" />
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Invoices"
        description={data ? `${formatNumber(data.totalItems)} invoices` : "Bill customers for offline or bulk orders."}
        action={
          <Button asChild>
            <Link href="/admin/invoices/new">
              <Plus className="size-4" /> New invoice
            </Link>
          </Button>
        }
      />
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by invoice ID"
        />
      </Toolbar>
      {error ? (
        <ErrorNotice error={error} title="Could not load invoices" />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(i) => i.id}
          loading={isPending}
          onRowClick={(i) => router.push(`/admin/invoices/${i.id}`)}
          emptyTitle="No invoices yet"
          emptyDescription="Invoices you create are emailed to the customer and listed here."
        />
      )}
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}

export function AdminInvoiceForm({ id }: { id?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const editing = !!id;
  const existing = useQuery({
    queryKey: ["admin", "invoice", id],
    queryFn: () => admin.invoice(id!),
    enabled: editing,
  });

  const [head, setHead] = React.useState({
    to_name: "",
    to_mail: "",
    due_date: "",
    invoice_address: "",
    delivery_address: "",
  });
  const [vat, setVat] = React.useState("7.5");
  const [lines, setLines] = React.useState<Line[]>([newLine()]);
  const loaded = React.useRef(false);

  React.useEffect(() => {
    const inv = existing.data;
    if (!inv || loaded.current) return;
    loaded.current = true;
    setHead({
      to_name: inv.to_name ?? "",
      to_mail: inv.to_mail ?? "",
      due_date: inv.due_date ? inv.due_date.slice(0, 10) : "",
      invoice_address: inv.invoice_address ?? "",
      delivery_address: inv.delivery_address ?? "",
    });
    const items = inv.invoiceItemDetails ?? [];
    if (items[0]?.tax !== undefined) setVat(String(items[0].tax ?? 0));
    if (items.length)
      setLines(
        items.map((i) => ({
          key: String(i.id ?? Math.random()),
          id: i.id,
          product: i.product ?? "",
          title: i.title ?? "",
          quantity: String(i.quantity ?? 1),
          unitPrice: String(i.unitPrice ?? ""),
          discount: i.discount ? String(i.discount) : "",
          delivery_charge: i.delivery_charge ? String(i.delivery_charge) : "",
        })),
      );
  }, [existing.data]);

  const vatNum = Number(vat) || 0;
  const totals = lines.reduce(
    (acc, l) => {
      const t = lineTotals(l, vatNum);
      acc.net += t.net;
      acc.tax += t.tax;
      acc.delivery += Number(l.delivery_charge) || 0;
      acc.discount += Number(l.discount) || 0;
      acc.total += t.total;
      return acc;
    },
    { net: 0, tax: 0, delivery: 0, discount: 0, total: 0 },
  );

  const save = useMutation({
    mutationFn: () => {
      const invoice_item: InvoiceItem[] = lines.map((l) => {
        const t = lineTotals(l, vatNum);
        return {
          ...(l.id ? { id: l.id } : {}),
          product: l.product.trim(),
          title: l.title.trim(),
          quantity: Number(l.quantity) || 0,
          unitPrice: Number(l.unitPrice) || 0,
          discount: Number(l.discount) || 0,
          delivery_charge: Number(l.delivery_charge) || 0,
          netAmount: t.net,
          tax: vatNum,
          total: t.total,
        };
      });
      const payload: InvoicePayload = {
        from_name: FROM_NAME,
        from_mail: FROM_MAIL,
        issue_date: new Date().toISOString().slice(0, 10),
        to_name: head.to_name.trim(),
        to_mail: head.to_mail.trim(),
        due_date: head.due_date,
        invoice_address: head.invoice_address.trim(),
        delivery_address: head.delivery_address.trim(),
        invoice_item,
      };
      return editing
        ? admin.updateInvoice(id!, { ...payload, id: id!, invoice_id: existing.data?.invoice_id })
        : admin.createInvoice(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Invoice updated and re-sent" : "Invoice created and emailed");
      void queryClient.invalidateQueries({ queryKey: ["admin", "invoices"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "invoice", id] });
      router.push(editing ? `/admin/invoices/${id}` : "/admin/invoices");
    },
    onError: toastError("Could not save the invoice"),
  });

  if (editing && existing.isPending) return <Skeleton className="h-96 w-full" />;
  if (editing && existing.error) return <ErrorNotice error={existing.error} title="Could not load this invoice" />;

  const setLine = (key: string, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  return (
    <>
      <BackLink href="/admin/invoices">Invoices</BackLink>
      <PageHeader
        title={editing ? `Edit invoice ${existing.data?.invoice_id ?? ""}` : "New invoice"}
        description="The customer receives the invoice by email when you save."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (lines.every((l) => !l.title.trim())) {
            toast.error("Add at least one line item");
            return;
          }
          save.mutate();
        }}
        className="space-y-5"
      >
        <Panel title="Customer">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Customer name" required htmlFor="inv-name">
              <Input id="inv-name" required value={head.to_name} onChange={(e) => setHead({ ...head, to_name: e.target.value })} />
            </Field>
            <Field label="Customer email" required htmlFor="inv-mail">
              <Input id="inv-mail" type="email" required value={head.to_mail} onChange={(e) => setHead({ ...head, to_mail: e.target.value })} />
            </Field>
            <Field label="Billing address" required htmlFor="inv-addr">
              <Textarea id="inv-addr" rows={2} required value={head.invoice_address} onChange={(e) => setHead({ ...head, invoice_address: e.target.value })} />
            </Field>
            <Field label="Delivery address" required htmlFor="inv-del">
              <Textarea id="inv-del" rows={2} required value={head.delivery_address} onChange={(e) => setHead({ ...head, delivery_address: e.target.value })} />
            </Field>
            <Field label="Due date" required htmlFor="inv-due">
              <DateInput id="inv-due" required value={head.due_date} onChange={(v) => setHead({ ...head, due_date: v })} />
            </Field>
            <Field label="VAT %" htmlFor="inv-vat" hint="Applied to every line's net amount.">
              <Input id="inv-vat" type="number" min={0} max={100} step="0.01" value={vat} onChange={(e) => setVat(e.target.value)} />
            </Field>
          </div>
        </Panel>

        <Panel
          title="Line items"
          action={
            <Button type="button" size="sm" variant="subtle" onClick={() => setLines((l) => [...l, newLine()])}>
              <Plus className="size-4" /> Add line
            </Button>
          }
        >
          <div className="space-y-4">
            {lines.map((l, i) => {
              const t = lineTotals(l, vatNum);
              return (
                <div key={l.key} className="rounded-lg border border-line p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Line {i + 1}</span>
                    {lines.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove line ${i + 1}`}
                        className="text-(--color-danger)"
                        onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <Field label="Item" required htmlFor={`li-t-${l.key}`}>
                      <Input id={`li-t-${l.key}`} required value={l.title} onChange={(e) => setLine(l.key, { title: e.target.value })} />
                    </Field>
                    <Field label="Description" htmlFor={`li-p-${l.key}`}>
                      <Input id={`li-p-${l.key}`} value={l.product} onChange={(e) => setLine(l.key, { product: e.target.value })} />
                    </Field>
                    <Field label="Qty" required htmlFor={`li-q-${l.key}`}>
                      <Input id={`li-q-${l.key}`} type="number" min={1} required value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} />
                    </Field>
                    <Field label="Unit price (₦)" required htmlFor={`li-u-${l.key}`}>
                      <Input id={`li-u-${l.key}`} type="number" min={0} step="0.01" required value={l.unitPrice} onChange={(e) => setLine(l.key, { unitPrice: e.target.value })} />
                    </Field>
                    <Field label="Delivery (₦)" htmlFor={`li-d-${l.key}`}>
                      <Input id={`li-d-${l.key}`} type="number" min={0} step="0.01" value={l.delivery_charge} onChange={(e) => setLine(l.key, { delivery_charge: e.target.value })} />
                    </Field>
                    <Field label="Discount (₦)" htmlFor={`li-x-${l.key}`}>
                      <Input id={`li-x-${l.key}`} type="number" min={0} step="0.01" value={l.discount} onChange={(e) => setLine(l.key, { discount: e.target.value })} />
                    </Field>
                  </div>
                  <p className="mt-2 text-right text-sm text-fg-muted">
                    Net {formatPrice(t.net)} · VAT {formatPrice(t.tax)} ·{" "}
                    <span className="font-semibold text-fg">Line total {formatPrice(t.total)}</span>
                  </p>
                </div>
              );
            })}
          </div>
          <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
            <TotalRow label="Net" value={totals.net} />
            <TotalRow label={`VAT (${vatNum}%)`} value={totals.tax} />
            <TotalRow label="Delivery" value={totals.delivery} />
            {totals.discount > 0 && <TotalRow label="Discount" value={-totals.discount} />}
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
              <dt>Total</dt>
              <dd>{formatPrice(totals.total)}</dd>
            </div>
          </dl>
        </Panel>

        <div className="flex justify-end gap-2">
          <Button asChild type="button" variant="ghost">
            <Link href="/admin/invoices">Cancel</Link>
          </Button>
          <Button type="submit" loading={save.isPending}>
            {editing ? "Save and re-send" : "Create and send"}
          </Button>
        </div>
      </form>
    </>
  );
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-fg-secondary">
      <dt>{label}</dt>
      <dd>{value < 0 ? `− ${formatPrice(-value)}` : formatPrice(value)}</dd>
    </div>
  );
}

export function AdminInvoiceView({ id }: { id: string }) {
  const { data: inv, isPending, error } = useQuery({
    queryKey: ["admin", "invoice", id],
    queryFn: () => admin.invoice(id),
  });
  if (isPending) return <Skeleton className="h-96 w-full" />;
  if (error || !inv)
    return (
      <>
        <BackLink href="/admin/invoices">Invoices</BackLink>
        <ErrorNotice error={error} title="Could not load this invoice" />
      </>
    );
  const items = inv.invoiceItemDetails ?? [];
  return (
    <>
      <div className="print:hidden">
        <BackLink href="/admin/invoices">Invoices</BackLink>
        <PageHeader
          title={`Invoice ${inv.invoice_id ?? `#${inv.id}`}`}
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" /> Print
              </Button>
              <Button asChild>
                <Link href={`/admin/invoices/${inv.id}/edit`}>
                  <Pencil className="size-4" /> Edit
                </Link>
              </Button>
            </div>
          }
        />
      </div>
      <Card className="mx-auto max-w-3xl p-6 sm:p-8">
        <div className="flex flex-wrap justify-between gap-6">
          <div>
            <p className="text-lg font-bold text-fg">{inv.from_name ?? FROM_NAME}</p>
            <p className="text-sm text-fg-muted">{inv.from_mail ?? FROM_MAIL}</p>
          </div>
          <div className="text-right text-sm">
            <p className="text-2xl font-bold tracking-tight text-fg">INVOICE</p>
            <p className="text-fg-muted">{inv.invoice_id}</p>
            <p className="mt-2 text-fg-muted">Issued {inv.issue_date ? formatDate(inv.issue_date) : "—"}</p>
            <p className="font-medium text-fg">Due {inv.due_date ? formatDate(inv.due_date) : "—"}</p>
          </div>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Bill to</p>
            <p className="mt-1 font-medium text-fg">{inv.to_name}</p>
            <p className="text-fg-muted">{inv.to_mail}</p>
            <p className="mt-1 whitespace-pre-line text-fg-secondary">{inv.invoice_address}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Deliver to</p>
            <p className="mt-1 whitespace-pre-line text-fg-secondary">{inv.delivery_address}</p>
          </div>
        </div>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-fg-muted">
                <th className="py-2 pr-3 font-semibold">Item</th>
                <th className="py-2 pr-3 text-right font-semibold">Qty</th>
                <th className="py-2 pr-3 text-right font-semibold">Unit</th>
                <th className="py-2 pr-3 text-right font-semibold">VAT</th>
                <th className="py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border-subtle)">
              {items.map((i, idx) => (
                <tr key={i.id ?? idx}>
                  <td className="py-2 pr-3">
                    <span className="block font-medium">{i.title}</span>
                    {i.product && <span className="block text-xs text-fg-muted">{i.product}</span>}
                  </td>
                  <td className="py-2 pr-3 text-right">{i.quantity}</td>
                  <td className="py-2 pr-3 text-right">{formatPrice(i.unitPrice)}</td>
                  <td className="py-2 pr-3 text-right">{i.tax ?? 0}%</td>
                  <td className="py-2 text-right font-medium">{formatPrice(i.total ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex justify-end">
          <p className="text-lg font-bold">Total {formatPrice(invoiceTotal(inv))}</p>
        </div>
      </Card>
    </>
  );
}
