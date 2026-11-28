"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { Rating } from "@/components/ui/rating";
import { admin } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { storeLogo } from "@/lib/utils/product";
import { formatNumber } from "@/lib/utils";
import type { StoreRow } from "@/types/admin";

export function AdminSellersTable() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [sellerStatus, setSellerStatus] = React.useState("approved");
  const debounced = useDebounce(search, 350);

  const { data, isPending } = useQuery({
    queryKey: ["admin", "stores", { page, search: debounced, sellerStatus }],
    queryFn: () =>
      admin.stores({ page, take: 20, search: debounced || undefined, sellerStatus }),
    placeholderData: keepPreviousData,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string | number; status: string }) =>
      admin.setStoreStatus(id, status),
    onSuccess: (_d, v) => {
      toast.success(v.status === "approved" ? "Store approved" : "Store status updated");
      void queryClient.invalidateQueries({ queryKey: ["admin", "stores"] });
    },
    onError: (e) =>
      toast.error("Could not update the store", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const columns: Column<StoreRow>[] = [
    {
      key: "store",
      header: "Store",
      cell: (s) => (
        <div className="flex items-center gap-3">
          <span className="relative size-9 shrink-0 overflow-hidden rounded-full border border-line">
            <Image src={storeLogo(s.logo_upload)} alt="" fill sizes="36px" className="object-cover" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-fg">{s.store_name}</span>
            <span className="block text-xs text-fg-muted">ID {s.id}</span>
          </span>
        </div>
      ),
    },
    {
      key: "types",
      header: "Business type",
      cell: (s) => (
        <span className="text-fg-muted">{s.business_types?.join(", ") || "—"}</span>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      cell: (s) =>
        (s.averageRating ?? 0) > 0 ? (
          <Rating value={s.averageRating ?? 0} count={s.ratings} size="xs" />
        ) : (
          <span className="text-xs text-fg-muted">No ratings</span>
        ),
    },
    {
      key: "orders",
      header: "Orders",
      cell: (s) => formatNumber(Number(s.order_count) || 0),
    },
    {
      key: "status",
      header: "Status",
      cell: (s) => {
        const status = String(s.status ?? "pending").toLowerCase();
        return (
          <Badge
            variant={
              status === "approved" ? "success" : status === "rejected" ? "danger" : "warning"
            }
            size="md"
          >
            {status}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (s) => {
        const status = String(s.status ?? "pending").toLowerCase();
        return (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {status !== "approved" && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Approve store"
                className="text-(--color-success)"
                onClick={() => setStatus.mutate({ id: s.id, status: "approved" })}
              >
                <Check className="size-4" />
              </Button>
            )}
            {status !== "rejected" && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Reject store"
                className="text-(--color-danger)"
                onClick={() => setStatus.mutate({ id: s.id, status: "rejected" })}
              >
                <X className="size-4" />
              </Button>
            )}
            {s.slug && (
              <Button asChild variant="ghost" size="icon-sm" aria-label="View storefront">
                <Link href={`/store/${s.slug}`} target="_blank">
                  <ExternalLink className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Sellers & stores"
        description={
          data ? `${formatNumber(data.totalItems)} ${sellerStatus} stores` : undefined
        }
        action={
          <Select
            value={sellerStatus}
            onChange={(e) => {
              setSellerStatus(e.target.value);
              setPage(1);
            }}
            className="w-52"
            aria-label="Filter stores by approval state"
          >
            <option value="approved">Approved sellers</option>
            <option value="pending">Pending approval</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Deactivated</option>
          </Select>
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search stores"
          className="pl-9"
          aria-label="Search stores"
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(s) => String(s.id)}
        onRowClick={(s) => router.push(`/admin/sellers/${s.id}`)}
        loading={isPending}
        emptyTitle={`No ${sellerStatus} stores`}
        emptyDescription="Try another approval state, or clear the search."
      />

      {data && data.totalPages > 1 && (
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} className="mt-6" />
      )}
    </>
  );
}
