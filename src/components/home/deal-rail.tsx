import Image from "next/image";
import Link from "next/link";
import { cn, formatPrice } from "@/lib/utils";
import { pricing, productHref, productImage } from "@/lib/utils/product";
import { Rail } from "./rail";
import type { ProductSummary } from "@/types/domain";

/**
 * The flash-deal tile. Louder than the standard card on purpose: the saving
 * leads, and a stock bar appears only when the remaining units are genuinely
 * low — no invented "sold" figures.
 */
function DealTile({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const { price, wasPrice, discountPercent } = pricing(product);
  const units = Math.max(0, Math.floor(Number(product.unit) || 0));
  const scarce = units > 0 && units <= 10;

  return (
    <Link
      href={productHref(product)}
      className="group flex w-[9.5rem] shrink-0 flex-col overflow-hidden rounded-xl bg-surface transition-transform duration-300 ease-(--ease-out-soft) hover:-translate-y-1 sm:w-44"
    >
      <span className="relative block aspect-square overflow-hidden bg-white">
        <Image
          src={productImage(product)}
          alt={product.title || product.name}
          fill
          priority={priority}
          sizes="176px"
          className="object-contain p-2 transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-105"
        />
        {discountPercent ? (
          <span className="absolute top-0 left-0 rounded-br-xl bg-(--color-deal) px-2 py-1 text-2xs font-extrabold text-white">
            -{discountPercent}%
          </span>
        ) : null}
      </span>

      <span className="flex flex-1 flex-col gap-1 p-2.5">
        <span className="flex items-baseline gap-1.5">
          <span className="text-base font-extrabold tracking-tight text-(--color-deal)">
            {formatPrice(price)}
          </span>
          {wasPrice ? (
            <span className="text-2xs text-fg-muted line-through">{formatPrice(wasPrice)}</span>
          ) : null}
        </span>
        <span className="line-clamp-2 text-xs text-fg-secondary group-hover:text-brand-600">
          {product.title || product.name}
        </span>

        {scarce && (
          <span className="mt-auto block pt-1">
            <span className="block h-1 w-full overflow-hidden rounded-full bg-ink-100">
              <span
                className="block h-full rounded-full bg-(--color-deal)"
                style={{ width: `${Math.max(12, (units / 10) * 100)}%` }}
              />
            </span>
            <span className="mt-1 block text-2xs font-semibold text-(--color-deal)">
              Only {units} left
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}

export function DealRail({
  products,
  tone = "inverse",
  className,
}: {
  products: ProductSummary[];
  tone?: "default" | "inverse";
  className?: string;
}) {
  if (products.length === 0) return null;
  return (
    <Rail tone={tone} className={cn(className)} ariaLabel="Flash deals">
      {products.map((p, i) => (
        <DealTile key={`${p.pid}-${i}`} product={p} priority={i < 4} />
      ))}
    </Rail>
  );
}
