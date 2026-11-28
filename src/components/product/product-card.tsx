"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Heart, Plus } from "lucide-react";
import { Rating } from "@/components/ui/rating";
import { Price } from "@/components/ui/price";
import { cn } from "@/lib/utils";
import { inStock, pricing, productHref, productImage } from "@/lib/utils/product";
import { useCart } from "@/hooks/use-cart";
import { useUiStore } from "@/store/ui-store";
import type { ProductSummary } from "@/types/domain";

export function ProductCard({
  product,
  priority = false,
  compact = false,
  className,
}: {
  product: ProductSummary;
  /** Set on the first row so the LCP image is not lazy-loaded. */
  priority?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { addToCart } = useCart();
  const wishlist = useUiStore((s) => s.wishlist);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);

  const { price, wasPrice, discountPercent } = pricing(product);
  const available = inStock(product);
  const saved = wishlist.includes(product.pid);
  const href = productHref(product);
  const [justAdded, setJustAdded] = React.useState(false);

  // Sellers routinely enter placeholder stock (1,000–10,000), so a figure on
  // every card is noise rather than information. Only genuine scarcity is
  // worth a line: it is the part that changes a buyer's decision.
  const units = Math.max(0, Math.floor(Number(product.unit) || 0));
  const lowStock = units > 0 && units <= 5;
  const limited = units > 0 && units <= 20;

  React.useEffect(() => {
    if (!justAdded) return;
    const t = setTimeout(() => setJustAdded(false), 1500);
    return () => clearTimeout(t);
  }, [justAdded]);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border border-line bg-surface transition-shadow hover:shadow-(--shadow-raised)",
        className,
      )}
    >
      <Link href={href} className="relative block aspect-square overflow-hidden bg-white">
        <Image
          src={productImage(product)}
          alt={product.title || product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
          priority={priority}
          className="object-contain p-2 transition-transform duration-300 ease-(--ease-out-soft) group-hover:scale-105"
        />

        {discountPercent ? (
          <span className="absolute left-2 top-2 rounded-sm bg-(--color-deal) px-1.5 py-0.5 text-2xs font-bold text-white">
            -{discountPercent}%
          </span>
        ) : null}

        {!available && (
          <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs font-bold uppercase tracking-wide text-ink-700">
            Out of stock
          </span>
        )}
      </Link>

      {available && (
        <button
          type="button"
          onClick={() => {
            addToCart(product);
            setJustAdded(true);
          }}
          aria-label={`Add ${product.title || product.name} to cart`}
          title="Add to cart"
          className={cn(
            "absolute right-2 top-2 grid size-9 place-items-center rounded-full text-white shadow-(--shadow-card) transition-all duration-200 hover:scale-105",
            justAdded ? "bg-(--color-success)" : "bg-ink-900/80 backdrop-blur hover:bg-brand-500",
          )}
        >
          {justAdded ? <Check className="size-4.5" /> : <Plus className="size-5" />}
        </button>
      )}

      <button
        type="button"
        onClick={() => toggleWishlist(product.pid)}
        aria-label={saved ? "Remove from saved items" : "Save for later"}
        aria-pressed={saved}
        className={cn(
          "absolute right-2 grid size-8 place-items-center rounded-full bg-white/90 text-ink-600 shadow-(--shadow-card) backdrop-blur transition-all duration-200 hover:scale-105 hover:text-(--color-deal)",
          available ? "top-13 right-2.5" : "top-2",
        )}
      >
        <Heart className={cn("size-4", saved && "fill-(--color-deal) text-(--color-deal)")} />
      </button>

      <div className={cn("flex flex-1 flex-col gap-1.5", compact ? "p-2" : "p-3")}>
        <Link href={href} className="line-clamp-2 text-sm text-fg hover:text-brand-600">
          {product.title || product.name}
        </Link>

        <Price value={price} wasPrice={wasPrice} size={compact ? "sm" : "md"} />

        {product.totalReviews > 0 && (
          <Rating value={product.averageRating} count={product.totalReviews} size="xs" />
        )}

        {product.storeDetails?.store_name && !compact && (
          <p className="truncate text-2xs text-fg-muted">
            by <span className="text-fg-secondary">{product.storeDetails.store_name}</span>
          </p>
        )}

        {available && limited && (
          <p
            className={cn(
              "mt-auto flex items-center gap-1.5 pt-1 text-2xs font-bold",
              lowStock ? "text-(--color-deal)" : "text-(--color-warning)",
            )}
          >
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            {lowStock ? `Only ${units} left` : `${units} left in stock`}
          </p>
        )}
      </div>
    </article>
  );
}

/** Dense horizontal variant used in rails and the "recently viewed" strip. */
export function ProductTile({ product }: { product: ProductSummary }) {
  const { price, wasPrice } = pricing(product);
  return (
    <Link
      href={productHref(product)}
      className="group flex w-36 shrink-0 flex-col gap-1.5 sm:w-40"
    >
      <div className="relative aspect-square overflow-hidden rounded-md border border-line bg-white">
        <Image
          src={productImage(product)}
          alt={product.title || product.name}
          fill
          sizes="160px"
          className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <p className="line-clamp-2 text-xs text-fg group-hover:text-brand-600">
        {product.title || product.name}
      </p>
      <Price value={price} wasPrice={wasPrice} size="sm" />
      {/* This is the review count; there is no sales figure in the payload. */}
      {product.totalReviews > 0 && (
        <Rating value={product.averageRating} count={product.totalReviews} size="xs" />
      )}
    </Link>
  );
}
