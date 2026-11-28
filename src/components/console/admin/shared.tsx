"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ImageUp, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { DateInput } from "@/components/ui/date-input";

/** Today as `YYYY-MM-DD` in the viewer's timezone. */
export function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
import { admin } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Toasts the server's own message — it is usually the useful part. */
export function toastError(title: string) {
  return (e: unknown) =>
    toast.error(title, { description: e instanceof Error ? e.message : undefined });
}

/** Turns `out_for_delivery` into "Out for delivery". */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  const s = String(value).replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const TONE: Record<string, React.ComponentProps<typeof Badge>["variant"]> = {
  approved: "success",
  active: "success",
  success: "success",
  completed: "success",
  delivered: "success",
  paid: "success",
  pending: "warning",
  requested: "warning",
  review: "warning",
  processing: "info",
  rejected: "danger",
  failed: "danger",
  cancelled: "danger",
  suspended: "danger",
  expired: "neutral",
  inactive: "neutral",
};

/** One badge for every approval, payment and lifecycle state in the console. */
export function StatusBadge({ status }: { status: string | boolean | null | undefined }) {
  const key =
    typeof status === "boolean"
      ? status
        ? "active"
        : "inactive"
      : String(status ?? "pending").toLowerCase();
  return (
    <Badge variant={TONE[key] ?? "neutral"} size="md">
      {humanize(key)}
    </Badge>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full max-w-sm", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9"
        aria-label={placeholder}
      />
    </div>
  );
}

/** A row of filters above a table; wraps on narrow screens. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-3">{children}</div>;
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"
    >
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}

/** A titled card section on detail pages. */
export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={className}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-sm font-bold text-fg">{title}</h2>
        {action}
      </div>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </Card>
  );
}

/** Label/value pairs. Empty values render as a dash rather than vanishing. */
export function DetailList({
  items,
  columns = 1,
}: {
  items: Array<[label: string, value: React.ReactNode]>;
  columns?: 1 | 2;
}) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-3", columns === 2 && "sm:grid-cols-2")}>
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-fg-muted">{label}</dt>
          <dd className="mt-0.5 break-words text-sm text-fg">
            {value === null || value === undefined || value === "" ? "—" : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A link to a document (ID, TRN…) that may or may not have been uploaded. */
export function DocLink({ href, label = "View document" }: { href?: string | null; label?: string }) {
  if (!href) return <span className="text-fg-muted">Not provided</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
      {label}
    </a>
  );
}

export function ErrorNotice({ error, title = "Could not load this" }: { error: unknown; title?: string }) {
  return (
    <div className="rounded-lg border border-(--color-danger)/30 bg-(--color-danger-soft) px-4 py-3 text-sm">
      <p className="font-semibold text-(--color-danger)">{title}</p>
      <p className="text-fg-secondary">
        {error instanceof Error ? error.message : "The server rejected the request."}
      </p>
    </div>
  );
}

/** "Are you sure?" for destructive actions. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} description={description}>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant={tone} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Approve / reject with an optional remark — the shape every approval queue
 * in the console shares (stores, sellers, boosts, partners, subaccounts).
 */
export function DecisionDialog({
  open,
  onOpenChange,
  subject,
  decision,
  remarkRequired,
  remarkLabel = "Remark",
  loading,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: string;
  decision: "approved" | "rejected";
  /** Rejections usually need a reason the applicant will see. */
  remarkRequired?: boolean;
  remarkLabel?: string;
  loading?: boolean;
  onSubmit: (remark: string) => void;
}) {
  const [remark, setRemark] = React.useState("");
  React.useEffect(() => {
    if (open) setRemark("");
  }, [open]);
  const approving = decision === "approved";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`${approving ? "Approve" : "Reject"} ${subject}`}
        description={
          approving
            ? "The applicant is notified and gains access straight away."
            : "The applicant is notified with the reason you give."
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(remark.trim());
          }}
        >
          <Field label={remarkLabel} required={remarkRequired} htmlFor="decision-remark">
            <Textarea
              id="decision-remark"
              rows={3}
              required={remarkRequired}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder={approving ? "Optional" : "Explain what needs to change"}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={approving ? "primary" : "danger"} loading={loading}>
              {approving ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "packed",
  "dispatched",
  "shipped",
  "out_for_delivery",
  "picked_up",
  "delivered",
  "cancelled",
  "rejected",
  "failed",
  "substitution",
  "waiting_refund",
] as const;

/** Status, buyer-facing remark and optional expected delivery date. */
export function OrderStatusDialog({
  open,
  onOpenChange,
  current,
  loading,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current?: string;
  loading?: boolean;
  onSubmit: (payload: { status: string; remark?: string; delivery_date?: string }) => void;
}) {
  const [status, setStatus] = React.useState("");
  const [remark, setRemark] = React.useState("");
  const [date, setDate] = React.useState("");
  React.useEffect(() => {
    if (open) {
      setStatus("");
      setRemark("");
      setDate("");
    }
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Update order status" description={`Currently ${humanize(current)}.`}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              status,
              remark: remark.trim() || undefined,
              delivery_date: date ? new Date(date).toISOString() : undefined,
            });
          }}
        >
          <Field label="New status" required htmlFor="os-status">
            <Select id="os-status" required value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Choose a status</option>
              {ORDER_STATUSES.filter((s) => s !== current).map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Remark" htmlFor="os-remark" hint="Shown to the buyer in their order timeline.">
            <Textarea id="os-remark" rows={2} value={remark} onChange={(e) => setRemark(e.target.value)} />
          </Field>
          <Field label="Expected delivery" htmlFor="os-date">
            <DateInput id="os-date" value={date} onChange={setDate} min={todayLocal()} placeholder="No date set" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Update status
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * An image URL with an upload button beside it.
 *
 * Upload goes through `img_compress/compress`. When storage is misconfigured
 * on the backend the upload fails with its message, and a pasted URL still
 * works — so a broken bucket never blocks an edit.
 */
export function ImageField({
  label,
  value,
  onChange,
  required,
  id,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
  id: string;
}) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      onChange(await admin.uploadImage(file));
      toast.success("Image uploaded");
    } catch (e) {
      toastError("Upload failed — paste an image URL instead")(e);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <Field label={label} required={required} htmlFor={id}>
      <div className="flex gap-2">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-supplied hosts
          <img
            src={value}
            alt=""
            className="size-10 shrink-0 rounded-md border border-line bg-white object-cover"
          />
        ) : null}
        <Input
          id={id}
          type="url"
          required={required}
          value={value}
          placeholder="https://…"
          onChange={(e) => onChange(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          loading={uploading}
          onClick={() => fileRef.current?.click()}
          aria-label={`Upload ${label.toLowerCase()}`}
        >
          <ImageUp className="size-4" />
          <span className="hidden sm:inline">Upload</span>
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </div>
    </Field>
  );
}

/** Paging for endpoints that return everything at once. */
export function usePagedSlice<T>(rows: T[], pageSize: number, resetKey: unknown) {
  const [page, setPage] = React.useState(1);
  React.useEffect(() => setPage(1), [resetKey]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  return {
    page: safePage,
    setPage,
    totalPages,
    items: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
  };
}

/** Tab strip that drives a query-string-free local state, used on detail pages. */
export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string; count?: number }>;
}) {
  return (
    <div role="tablist" className="scrollbar-none mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors",
            value === o.value
              ? "text-brand-600 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-brand-500"
              : "text-fg-muted hover:text-fg",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className="ml-1.5 rounded-full bg-surface-sunken px-1.5 text-2xs text-fg-muted">
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Buyer's display name across registered and guest orders. */
export function orderCustomer(o: {
  userDetails?: { name?: string; first_name?: string; last_name?: string; email?: string } | null;
  guest_first_name?: string | null;
  guest_last_name?: string | null;
  guest_email?: string | null;
  delivery_full_name?: string | null;
  customer_name?: string;
}): { name: string; email?: string } {
  const u = o.userDetails;
  if (u) {
    return {
      name: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.name || "Customer",
      email: u.email,
    };
  }
  const guest = [o.guest_first_name, o.guest_last_name].filter(Boolean);
  // Several guests type the same name in both fields.
  const name =
    (guest.length === 2 && guest[0] === guest[1] ? guest[0] : guest.join(" ")) ||
    o.customer_name ||
    o.delivery_full_name ||
    "Guest";
  return { name: String(name), email: o.guest_email ?? undefined };
}
