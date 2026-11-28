"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { DataTable, type Column } from "@/components/console/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { seller } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { formatNumber, formatPrice } from "@/lib/utils";
import { productImage, productHref } from "@/lib/utils/product";
import type { ProductSummary } from "@/types/domain";
import { useAuth } from "@/hooks/use-auth";

export function SellerProductsTable() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const storeId = user?.store_id ?? "";
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [pendingDelete, setPendingDelete] = React.useState<ProductSummary | null>(null);

  const { data, isPending } = useQuery({
    queryKey: ["seller", "products", storeId, { page, search: debouncedSearch }],
    queryFn: () => seller.products(storeId, { page, take: 20, search: debouncedSearch || undefined }),
    placeholderData: keepPreviousData,
    enabled: Boolean(storeId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seller", "products"] });

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string | number; status: boolean }) =>
      seller.setProductStatus(id, status),
    onSuccess: (_data, variables) => {
      toast.success(variables.status ? "Product published" : "Product hidden");
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not update the product", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  const remove = useMutation({
    mutationFn: (id: string | number) => seller.deleteProduct(id),
    onSuccess: () => {
      toast.success("Product deleted");
      setPendingDelete(null);
      void invalidate();
    },
    onError: (e) =>
      toast.error("Could not delete the product", {
        description: e instanceof Error ? e.message : undefined,
      }),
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
            <Link
              href={productHref(p)}
              target="_blank"
              className="line-clamp-1 text-sm font-medium text-fg hover:text-brand-600"
            >
              {p.title || p.name}
            </Link>
            <span className="block text-xs text-fg-muted">ID {p._id}</span>
          </span>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      cell: (p) => <span className="font-semibold">{formatPrice(p.price)}</span>,
    },
    {
      key: "stock",
      header: "Stock",
      cell: (p) => (
        <span
          className={
            p.unit <= 0
              ? "text-(--color-danger)"
              : p.unit <= 5
                ? "text-(--color-warning)"
                : "text-fg"
          }
        >
          {formatNumber(p.unit)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <Badge variant={p.status ? "success" : "neutral"} size="md">
          {p.status ? "Live" : "Hidden"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (p) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={p.status ? "Hide product" : "Publish product"}
            onClick={() => toggleStatus.mutate({ id: p._id, status: !p.status })}
          >
            {p.status ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete product"
            className="text-(--color-danger)"
            onClick={() => setPendingDelete(p)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Products"
        description={
          data ? `${formatNumber(data.totalItems)} products in your catalogue` : undefined
        }
        action={
          <Button asChild>
            <Link href="/seller/products/new">
              <Plus className="size-4" /> Add product
            </Link>
          </Button>
        }
      />

      <div className="mb-4 relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search your products"
          className="pl-9"
          aria-label="Search products"
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(p) => String(p._id)}
        loading={isPending}
        emptyTitle={debouncedSearch ? "No matching products" : "No products yet"}
        emptyDescription={
          debouncedSearch
            ? "Try a different search term."
            : "Add your first product to start selling."
        }
      />

      {data && data.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={data.totalPages}
          onChange={setPage}
          className="mt-6"
        />
      )}

      <Dialog open={Boolean(pendingDelete)} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <DialogContent
          title="Delete this product?"
          description="This removes the listing from the marketplace. It cannot be undone."
        >
          <p className="text-sm text-fg-secondary">
            <span className="font-semibold text-fg">
              {pendingDelete?.title || pendingDelete?.name}
            </span>{" "}
            will no longer be visible to buyers.
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => pendingDelete && remove.mutate(pendingDelete._id)}
            >
              Delete product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
