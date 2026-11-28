"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { catalog, type SortKey } from "@/lib/api";
import {
  applyClientFilters,
  emptyFilters,
  FilterChips,
  FilterPanel,
  type Filters,
} from "./filter-panel";
import type { SubCategory } from "@/types/domain";
import { inStockOnly } from "@/lib/utils/product";

const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: "relevance", label: "Most relevant" },
  { value: "newest", label: "Newest arrivals" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Best rated" },
];

/**
 * Most of the catalogue is sold out and the API can neither filter nor sort
 * by stock, so each page asks for a large batch and shows only what is in
 * stock. Nothing in stock is skipped, and page numbers stay stable.
 */
const PAGE_SIZE = 72;

/**
 * The shared results surface behind /search and /category/[slug].
 *
 * Price, rating and stock are applied client-side on each page of results:
 * the upstream search endpoint ignores those parameters, and silently
 * returning unfiltered results would be worse than filtering what we have.
 */
export function ResultsView({
  heading,
  query,
  categoryId,
  subCategoryId,
  subCategories = [],
  mode = "single",
}: {
  heading: string;
  query?: string;
  /** Filters to a whole department. */
  categoryId?: string | number;
  /** Filters to one sub-category; takes precedence over `categoryId`. */
  subCategoryId?: string | number;
  /** Offered as refinements in the filter panel. */
  subCategories?: SubCategory[];
  mode?: "multi" | "single";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const sort = (searchParams.get("sort") as SortKey) || "relevance";
  const [filters, setFilters] = React.useState<Filters>(emptyFilters);

  // A sub-category chosen in the filter panel narrows within the department.
  const effectiveSubCategory = filters.subCategory ?? subCategoryId;

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["search", { query, categoryId, effectiveSubCategory, sort, page, mode }],
    queryFn: () =>
      catalog.search(
        {
          query,
          category: categoryId,
          subCategory: effectiveSubCategory,
          sort,
          page,
          take: PAGE_SIZE,
        },
        mode,
      ),
    placeholderData: keepPreviousData,
  });

  // Changing a server-side filter invalidates the current page number.
  React.useEffect(() => {
    if (page > 1 && filters.subCategory) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("page");
      router.replace(`?${next.toString()}`, { scroll: false });
    }
    // Only react to the filter itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.subCategory]);

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    router.push(`?${next.toString()}`, { scroll: true });
  }

  const raw = inStockOnly(data?.items ?? []);
  const products = applyClientFilters(raw, filters);
  const hiddenByFilters = raw.length - products.length;
  const morePages = Boolean(data && page < data.totalPages);

  return (
    <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-36 rounded-lg border border-line bg-surface p-4">
          <FilterPanel value={filters} onChange={setFilters} subCategories={subCategories} />
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-fg">{heading}</h1>
            <p className="text-xs text-fg-muted">
              {isPending
                ? "Searching…"
                : data?.groupedByStore
                  ? // Multi-store mode pages by store, so the API's count is a
                    // store count — report both rather than mislabel it.
                    `${products.length} products from ${(data.storeCount ?? 0).toLocaleString("en-NG")} stores`
                  : // The API's total includes sold-out items, so count what is shown.
                    `${products.length.toLocaleString("en-NG")} in stock${
                      data && data.totalPages > 1 ? ` · page ${page} of ${data.totalPages}` : ""
                    }`}
              {hiddenByFilters > 0 && ` · ${hiddenByFilters} hidden by filters`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <SlidersHorizontal className="size-4" /> Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="left" title="Filters">
                <div className="p-4">
                  <FilterPanel value={filters} onChange={setFilters} subCategories={subCategories} />
                </div>
              </SheetContent>
            </Sheet>

            <label className="flex items-center gap-2 text-xs text-fg-muted">
              <span className="hidden sm:inline">Sort</span>
              <Select
                value={sort}
                onChange={(e) => setParam("sort", e.target.value)}
                className="h-9 w-44"
                aria-label="Sort results"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </div>

        <FilterChips filters={filters} onChange={setFilters} />

        <div className="mt-4">
          {isError ? (
            <div className="rounded-lg border border-(--color-danger)/30 bg-(--color-danger-soft) p-6 text-center">
              <p className="font-semibold text-(--color-danger)">Could not load results</p>
              <p className="mt-1 text-sm text-fg-secondary">
                {error instanceof Error ? error.message : "Please try again."}
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => router.refresh()}>
                Retry
              </Button>
            </div>
          ) : (
            <ProductGrid
              products={products}
              loading={isPending}
              columns="wide"
              emptyTitle={
                morePages
                  ? "Nothing in stock on this page"
                  : query
                    ? `No results for "${query}"`
                    : "Nothing here yet"
              }
              emptyDescription={
                morePages
                  ? "Try the next page — more products are listed there."
                  : "Try fewer filters, a shorter search term, or a different category."
              }
            />
          )}
        </div>

        {data && data.totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={data.totalPages}
            onChange={(p) => setParam("page", String(p))}
            className="mt-8"
          />
        )}
      </div>
    </div>
  );
}
