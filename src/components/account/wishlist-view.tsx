"use client";

import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { catalog } from "@/lib/api";
import { useUiStore } from "@/store/ui-store";
import { useEffect, useState } from "react";
import type { ProductSummary } from "@/types/domain";

/**
 * Saved items are stored locally as product ids, so the page fetches each one.
 * Queries are shared with the product pages' cache, so revisits are instant.
 */
export function WishlistView() {
  const wishlist = useUiStore((s) => s.wishlist);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const results = useQueries({
    queries: wishlist.map((pid) => ({
      queryKey: ["product", pid],
      queryFn: () => catalog.product(pid),
      staleTime: 5 * 60_000,
    })),
  });

  if (!mounted) return <ProductGridSkeleton count={6} />;

  if (wishlist.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No saved items yet"
        description="Tap the heart on any product to keep it here for later."
        action={
          <Button asChild>
            <Link href="/">Browse products</Link>
          </Button>
        }
      />
    );
  }

  const loading = results.some((r) => r.isPending);
  const products = results
    .map((r) => r.data)
    .filter((p): p is ProductSummary => Boolean(p));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-fg">
          Saved items{" "}
          <span className="font-normal text-fg-muted">({wishlist.length})</span>
        </h1>
      </div>
      {/* Saved items stay visible when they sell out, marked as such. */}
      <ProductGrid products={products} loading={loading} columns="wide" showOutOfStock />
    </div>
  );
}
