"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownCircle, ShieldCheck, Store } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/console/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { admin } from "@/lib/api";
import { formatDate, formatDateTime, formatPrice, initials } from "@/lib/utils";
import type { AdminOrder, AdminUser } from "@/types/admin";
import { userName } from "./users-table";
import {
  BackLink,
  ConfirmDialog,
  DetailList,
  ErrorNotice,
  Panel,
  SegmentedTabs,
  humanize,
  toastError,
} from "./shared";

type Tab = "profile" | "orders" | "addresses";

export function AdminUserDetail({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<Tab>("profile");
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [makeActive, setMakeActive] = React.useState(true);
  const [upgradeOpen, setUpgradeOpen] = React.useState(false);
  const [downgradeOpen, setDowngradeOpen] = React.useState(false);

  const { data: user, isPending, error } = useQuery({
    queryKey: ["admin", "user", id],
    queryFn: () => admin.user(id),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "user", id] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  };

  const assign = useMutation({
    mutationFn: () => admin.assignAdmin(id, makeActive),
    onSuccess: () => {
      toast.success("Admin role assigned");
      setAssignOpen(false);
      refresh();
    },
    onError: toastError("Could not assign the admin role"),
  });

  const downgrade = useMutation({
    mutationFn: () => admin.downgradeToBuyer(id),
    onSuccess: () => {
      toast.success("User is now a buyer");
      setDowngradeOpen(false);
      refresh();
    },
    onError: toastError("Could not downgrade this user"),
  });

  if (isPending) return <Skeleton className="h-80 w-full" />;
  if (error || !user)
    return (
      <>
        <BackLink href="/admin/users">Users</BackLink>
        <ErrorNotice error={error} title="Could not load this user" />
      </>
    );

  const roles = new Set([user.role, user.active_role, user.type, ...(user.roles ?? [])].filter(Boolean).map(String));
  const isAdmin = roles.has("admin") || roles.has("super_admin");
  const isSeller = roles.has("seller") || !!user.store_id;

  return (
    <>
      <BackLink href="/admin/users">Users</BackLink>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-supplied hosts
            <img src={user.image} alt="" className="size-14 rounded-full border border-line object-cover" />
          ) : (
            <span className="grid size-14 place-items-center rounded-full bg-brand-50 text-lg font-bold text-brand-700">
              {initials(userName(user))}
            </span>
          )}
          <div>
            <h1 className="text-xl font-bold tracking-tight text-fg">{userName(user)}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              {[...roles].map((r) => (
                <Badge key={r} variant={r.includes("admin") ? "brand" : r === "seller" ? "info" : "neutral"} size="md">
                  {r.replace(/_/g, " ")}
                </Badge>
              ))}
              <span>User #{user._id}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isAdmin && (
            <Button variant="outline" onClick={() => setAssignOpen(true)}>
              <ShieldCheck className="size-4" /> Make admin
            </Button>
          )}
          {isSeller ? (
            <>
              {user.store_id && (
                <Button asChild variant="outline">
                  <Link href={`/admin/sellers/${user.store_id}`}>
                    <Store className="size-4" /> View store
                  </Link>
                </Button>
              )}
              <Button variant="outline" className="text-(--color-danger)" onClick={() => setDowngradeOpen(true)}>
                <ArrowDownCircle className="size-4" /> Downgrade to buyer
              </Button>
            </>
          ) : (
            <Button onClick={() => setUpgradeOpen(true)}>
              <Store className="size-4" /> Upgrade to seller
            </Button>
          )}
        </div>
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "profile", label: "Profile" },
          { value: "orders", label: "Orders" },
          { value: "addresses", label: "Addresses" },
        ]}
      />

      {tab === "profile" && <UserProfile user={user} />}
      {tab === "orders" && <UserOrders userId={id} />}
      {tab === "addresses" && <UserAddresses userId={id} />}

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent
          title={`Make ${userName(user)} an admin?`}
          description="They get full access to this console, including payouts and approvals."
        >
          <label className="flex items-center gap-2 text-sm text-fg">
            <input type="checkbox" className="size-4 accent-brand-500" checked={makeActive} onChange={(e) => setMakeActive(e.target.checked)} />
            Switch their active role to admin now
          </label>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button loading={assign.isPending} onClick={() => assign.mutate()}>
              Assign admin role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={downgradeOpen}
        onOpenChange={setDowngradeOpen}
        title={`Downgrade ${userName(user)} to a buyer?`}
        description="They lose access to the seller centre. Their store record is kept."
        confirmLabel="Downgrade"
        loading={downgrade.isPending}
        onConfirm={() => downgrade.mutate()}
      />

      <UpgradeToSellerDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} user={user} onDone={refresh} />
    </>
  );
}

function UserProfile({ user }: { user: AdminUser }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Account">
        <DetailList
          columns={2}
          items={[
            ["First name", user.first_name],
            ["Last name", user.last_name],
            ["Username", user.username],
            ["Email", user.email],
            ["Phone", user.phone ? [user.countrycode, user.phone].filter(Boolean).join(" ") : null],
            ["Joined", user.createdAt ? formatDate(user.createdAt) : null],
          ]}
        />
      </Panel>
      <Panel title="Status">
        <DetailList
          columns={2}
          items={[
            ["Account", user.is_deleted ? "Deleted" : user.status === false || user.is_active === false ? "Inactive" : "Active"],
            ["Email verified", user.mail_verify ? "Yes" : "No"],
            ["Phone verified", user.phone_verify ? "Yes" : "No"],
            ["Active role", humanize(user.active_role ?? user.role)],
            ["Admin invited", user.admin_invited_at ? formatDate(user.admin_invited_at) : null],
            ["Store", user.store_id ? <Link key="s" className="text-brand-600 hover:underline" href={`/admin/sellers/${user.store_id}`}>#{user.store_id}</Link> : null],
          ]}
        />
      </Panel>
    </div>
  );
}

function UserOrders({ userId }: { userId: string }) {
  const [page, setPage] = React.useState(1);
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "user-orders", userId, page],
    queryFn: () => admin.userOrders(userId, { page, take: 10 }),
    placeholderData: keepPreviousData,
  });
  const router = useRouter();
  const columns: Column<AdminOrder>[] = [
    { key: "ref", header: "Order", cell: (o) => <span className="font-medium">#{o.order_id}</span> },
    { key: "store", header: "Store", cell: (o) => <span className="text-fg-muted">{o.storeDetails?.store_name ?? "—"}</span> },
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
        onRowClick={(o) => router.push(`/admin/orders/${o.order_id}?id=${o.id}`)}
        emptyTitle="No orders yet"
      />
      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}

function UserAddresses({ userId }: { userId: string }) {
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "user-addresses", userId],
    queryFn: () => admin.userAddresses(userId),
  });
  if (isPending) return <Skeleton className="h-32 w-full" />;
  if (error) return <ErrorNotice error={error} title="Could not load addresses" />;
  if (!data?.length) return <EmptyState title="No saved addresses" />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.map((a) => (
        <Panel
          key={a.id}
          title={a.full_name ?? "Address"}
          action={a.is_default ? <Badge variant="success">Default</Badge> : undefined}
        >
          <p className="text-sm text-fg">{a.full_address}</p>
          <p className="text-sm text-fg-muted">{[a.city, a.state, a.country].filter(Boolean).join(", ")}</p>
          <p className="mt-2 text-xs text-fg-muted">
            {[a.phone_no, humanize(a.address_type ?? a.type)].filter((v) => v && v !== "—").join(" · ")}
          </p>
        </Panel>
      ))}
    </div>
  );
}

const UPGRADE_FIELDS: Array<{ key: string; label: string; required?: boolean; type?: string; hint?: string }> = [
  { key: "store_name", label: "Store name", required: true },
  { key: "seller_name", label: "Seller display name" },
  { key: "business_address", label: "Business address" },
  { key: "seller_country", label: "Seller country" },
  { key: "id_type", label: "ID type", hint: "e.g. NIN, passport" },
  { key: "trn_number", label: "TIN / TRN" },
  { key: "settlement_bank", label: "Settlement bank code" },
  { key: "settlement_account_number", label: "Settlement account number" },
  { key: "settlement_account_name", label: "Settlement account name" },
  { key: "password", label: "New password", type: "password", hint: "Optional — leave blank to keep theirs." },
];

function UpgradeToSellerDialog({
  open,
  onOpenChange,
  user,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  user: AdminUser;
  onDone: () => void;
}) {
  const [values, setValues] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    if (open)
      setValues({
        first_name: user.first_name ?? "",
        last_name: user.last_name ?? "",
        email: user.email ?? "",
        code: user.countrycode ?? "+234",
        phone: user.phone ?? "",
        seller_country: "Nigeria",
      });
  }, [open, user]);

  const upgrade = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(values)) if (v.trim()) payload[k] = v.trim();
      return admin.upgradeToSeller(user._id, payload);
    },
    onSuccess: () => {
      toast.success("User upgraded to seller");
      onOpenChange(false);
      onDone();
    },
    onError: toastError("Could not upgrade this user"),
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Upgrade to seller"
        description="Creates a store for this account. The store still goes through KYC approval."
        className="max-w-2xl"
      >
        <form
          className="max-h-[65vh] space-y-4 overflow-y-auto pr-1"
          onSubmit={(e) => {
            e.preventDefault();
            upgrade.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" required htmlFor="up-first">
              <Input id="up-first" required value={values.first_name ?? ""} onChange={set("first_name")} />
            </Field>
            <Field label="Last name" required htmlFor="up-last">
              <Input id="up-last" required value={values.last_name ?? ""} onChange={set("last_name")} />
            </Field>
            <Field label="Email" required htmlFor="up-email">
              <Input id="up-email" type="email" required value={values.email ?? ""} onChange={set("email")} />
            </Field>
            <Field label="Phone" htmlFor="up-phone">
              <div className="flex gap-2">
                <Input className="w-20" aria-label="Country code" value={values.code ?? ""} onChange={set("code")} />
                <Input id="up-phone" value={values.phone ?? ""} onChange={set("phone")} />
              </div>
            </Field>
            {UPGRADE_FIELDS.map((f) => (
              <Field key={f.key} label={f.label} required={f.required} hint={f.hint} htmlFor={`up-${f.key}`}>
                <Input
                  id={`up-${f.key}`}
                  type={f.type ?? "text"}
                  required={f.required}
                  autoComplete={f.type === "password" ? "new-password" : undefined}
                  value={values[f.key] ?? ""}
                  onChange={set(f.key)}
                />
              </Field>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={upgrade.isPending}>
              Upgrade to seller
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
