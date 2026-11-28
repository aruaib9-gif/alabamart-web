"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ExternalLink, Search } from "lucide-react";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { catalog } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatNumber, formatPrice } from "@/lib/utils";
import { productHref, productImage } from "@/lib/utils/product";
import type { ProductSummary } from "@/types/domain";

/**
 * Read-only marketplace-wide catalogue view.
 *
 * Admin edits go through the owning seller's console — the upstream product
 * endpoints are scoped to a store, so there is no safe marketplace-wide write.
 */
export function AdminProductsTable() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 350);

  const { data, isPending } = useQuery({
    queryKey: ["admin", "catalogue", { page, search: debounced }],
    queryFn: () =>
      debounced
        ? catalog.search({ query: debounced, page, take: 20 })
        : catalog.feed({ page, take: 20 }),
    placeholderData: keepPreviousData,
  });

  const columns: Column<ProductSummary>[] = [
    {
      key: "product",
      header: "Product",
      cell: (p) => (
        <div className="flex items-center gap-3">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-md border border-line bg-white">
            <Image src={productImage(p)} alt="" fill sizes="40px" className="object-contain p-1" />
          </span>
          <span className="min-w-0">
            <span className="line-clamp-1 text-sm font-medium text-fg">{p.title || p.name}</span>
            <span className="block text-xs text-fg-muted">ID {p._id}</span>
          </span>
        </div>
      ),
    },
    {
      key: "store",
      header: "Store",
      cell: (p) => (
        <span className="text-fg-muted">{p.storeDetails?.store_name ?? `#${p.store_id}`}</span>
      ),
    },
    {
      key: "price",
      header: "Price",
      cell: (p) => <span className="font-semibold">{formatPrice(p.price)}</span>,
    },
    { key: "stock", header: "Stock", cell: (p) => formatNumber(p.unit) },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <Badge variant={p.status ? "success" : "neutral"}>{p.status ? "Live" : "Hidden"}</Badge>
      ),
    },
    {
      key: "view",
      header: "",
      className: "text-right",
      cell: (p) => (
        <Button asChild variant="ghost" size="icon-sm" aria-label="View on storefront">
          <Link href={productHref(p)} target="_blank">
            <ExternalLink className="size-4" />
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Products"
        description={
          data
            ? `${formatNumber(data.totalItems)} products listed across all stores`
            : undefined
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
          placeholder="Search the catalogue"
          className="pl-9"
          aria-label="Search products"
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(p) => String(p.pid)}
        loading={isPending}
        emptyTitle="No products found"
      />

      {data && data.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={Math.min(data.totalPages, 500)}
          onChange={setPage}
          className="mt-6"
        />
      )}
    </>
  );
}
