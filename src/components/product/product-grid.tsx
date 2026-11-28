import { ProductCard } from "./product-card";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { inStockOnly } from "@/lib/utils/product";
import type { ProductSummary } from "@/types/domain";

export function ProductGrid({
  products,
  loading,
  emptyTitle = "No products found",
  emptyDescription = "Try a different search term or browse another category.",
  columns = "default",
  priorityCount = 6,
  showOutOfStock = false,
  className,
}: {
  products: ProductSummary[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  columns?: "default" | "wide";
  priorityCount?: number;
  /** Sold-out items are hidden unless a list is personal, like Saved items. */
  showOutOfStock?: boolean;
  className?: string;
}) {
  if (loading) return <ProductGridSkeleton />;

  const visible = showOutOfStock ? products : inStockOnly(products);

  if (visible.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div
      className={cn(
        "grid gap-3",
        columns === "wide"
          ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
          : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6",
        className,
      )}
    >
      {visible.map((p, i) => (
        <ProductCard key={`${p.pid}-${i}`} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
