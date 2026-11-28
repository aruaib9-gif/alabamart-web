"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDate, formatNumber, initials } from "@/lib/utils";
import type { AdminUser } from "@/types/admin";
import { ErrorNotice, SearchBox, Toolbar, toastError } from "./shared";

const ROLE_TONE: Record<string, React.ComponentProps<typeof Badge>["variant"]> = {
  admin: "brand",
  super_admin: "brand",
  seller: "info",
  driver: "warning",
  delivery_company: "warning",
  user: "neutral",
};

export function userName(u: Pick<AdminUser, "first_name" | "last_name" | "name">) {
  return [u.first_name, u.last_name].filter(Boolean).join(" ") || u.name || "Unnamed user";
}

export function AdminUsersTable() {
  const router = useRouter();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const debounced = useDebounce(search, 350);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "users", { page, search: debounced }],
    queryFn: () => admin.users({ page, take: 20, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });

  const columns: Column<AdminUser>[] = [
    {
      key: "user",
      header: "User",
      cell: (u) => (
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
            {initials(userName(u))}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-fg">{userName(u)}</span>
            <span className="block truncate text-xs text-fg-muted">{u.email}</span>
          </span>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      cell: (u) => (
        <span className="text-fg-muted">{u.phone ? [u.countrycode, u.phone].filter(Boolean).join(" ") : "—"}</span>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (u) => {
        const role = String(u.active_role ?? u.role ?? u.type ?? "user").toLowerCase();
        return (
          <Badge variant={ROLE_TONE[role] ?? "neutral"} size="md">
            {role.replace(/_/g, " ")}
          </Badge>
        );
      },
    },
    {
      key: "verified",
      header: "Email",
      cell: (u) => (
        <Badge variant={u.mail_verify ? "success" : "warning"}>
          {u.mail_verify ? "Verified" : "Unverified"}
        </Badge>
      ),
    },
    {
      key: "state",
      header: "Account",
      cell: (u) =>
        u.is_deleted ? (
          <Badge variant="danger">Deleted</Badge>
        ) : u.status === false || u.is_active === false ? (
          <Badge variant="neutral">Inactive</Badge>
        ) : (
          <Badge variant="success">Active</Badge>
        ),
    },
    {
      key: "joined",
      header: "Joined",
      cell: (u) => <span className="text-fg-muted">{u.createdAt ? formatDate(u.createdAt) : "—"}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Users"
        description={data ? `${formatNumber(data.totalItems)} accounts` : undefined}
        action={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="size-4" /> Invite admin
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
          placeholder="Search by name or email"
        />
      </Toolbar>

      {error ? (
        <ErrorNotice error={error} title="Could not load users" />
      ) : (
        <DataTable
          columns={columns}
          rows={data?.items ?? []}
          rowKey={(u) => String(u._id)}
          loading={isPending}
          onRowClick={(u) => router.push(`/admin/users/${u._id}`)}
          emptyTitle="No users found"
        />
      )}

      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}

      <InviteAdminDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </>
  );
}

function InviteAdminDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [form, setForm] = React.useState({ email: "", first_name: "", last_name: "" });
  React.useEffect(() => {
    if (open) setForm({ email: "", first_name: "", last_name: "" });
  }, [open]);
  const invite = useMutation({
    mutationFn: () =>
      admin.inviteAdmin({
        email: form.email.trim(),
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Invitation sent", { description: `${form.email} will get an email to set a password.` });
      onOpenChange(false);
    },
    onError: toastError("Could not send the invitation"),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Invite an admin"
        description="They receive an email and set their own password when they accept."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            invite.mutate();
          }}
        >
          <Field label="Email address" required htmlFor="inv-email">
            <Input
              id="inv-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="inv-first">
              <Input id="inv-first" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            </Field>
            <Field label="Last name" htmlFor="inv-last">
              <Input id="inv-last" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={invite.isPending}>
              Send invitation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
