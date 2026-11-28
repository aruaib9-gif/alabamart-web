import Image from "next/image";
import Link from "next/link";
import { Rating } from "@/components/ui/rating";
import { formatPrice } from "@/lib/utils";
import { pricing, productHref, productImage } from "@/lib/utils/product";
import type { ProductSummary } from "@/types/domain";

/**
 * Ranked tiles. The position is the point of a "trending" strip, so it is
 * shown rather than implied — a numbered chip that reads at a glance.
 */
export function TrendingTile({
  product,
  rank,
}: {
  product: ProductSummary;
  rank: number;
}) {
  const { price, wasPrice } = pricing(product);

  return (
    <Link
      href={productHref(product)}
      className="group flex w-[9.5rem] shrink-0 flex-col gap-2 sm:w-44"
    >
      <span className="relative block aspect-square overflow-hidden rounded-xl border border-line bg-white">
        <Image
          src={productImage(product)}
          alt={product.title || product.name}
          fill
          sizes="176px"
          className="object-contain p-2 transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-105"
        />
        <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-lg bg-ink-900/85 text-xs font-extrabold text-white backdrop-blur">
          {rank}
        </span>
      </span>

      <span className="line-clamp-2 text-xs text-fg group-hover:text-brand-600">
        {product.title || product.name}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-sm font-bold tracking-tight text-fg">{formatPrice(price)}</span>
        {wasPrice ? (
          <span className="text-2xs text-fg-muted line-through">{formatPrice(wasPrice)}</span>
        ) : null}
      </span>
      {product.totalReviews > 0 && (
        <Rating value={product.averageRating} count={product.totalReviews} size="xs" />
      )}
    </Link>
  );
}
