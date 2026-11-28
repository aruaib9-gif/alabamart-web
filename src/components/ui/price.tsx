import { cn, formatPrice } from "@/lib/utils";

/** Selling price with the struck-through list price and a discount chip. */
export function Price({
  value,
  wasPrice,
  discountPercent,
  size = "md",
  className,
}: {
  value: number;
  wasPrice?: number | null;
  discountPercent?: number | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const priceSize = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
    xl: "text-3xl",
  }[size];

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-bold tracking-tight text-fg", priceSize)}>
        {formatPrice(value)}
      </span>
      {wasPrice ? (
        <span className="text-xs text-fg-muted line-through">{formatPrice(wasPrice)}</span>
      ) : null}
      {discountPercent ? (
        <span className="rounded-sm bg-(--color-deal)/10 px-1 py-0.5 text-2xs font-bold text-(--color-deal)">
          -{discountPercent}%
        </span>
      ) : null}
    </div>
  );
}
