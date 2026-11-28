import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Read-only star rating. Half-stars come from a clipped overlay, not icons. */
export function Rating({
  value,
  count,
  size = "sm",
  showValue = false,
  className,
}: {
  value: number;
  count?: number;
  size?: "xs" | "sm" | "md";
  showValue?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(5, Number(value) || 0));
  const px = size === "xs" ? 11 : size === "sm" ? 13 : 16;
  const starClass = size === "xs" ? "size-[11px]" : size === "sm" ? "size-[13px]" : "size-4";

  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label={`Rated ${clamped.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`}
    >
      <span className="relative inline-flex" style={{ height: px }}>
        <span className="inline-flex">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className={cn(starClass, "text-ink-300")} fill="currentColor" />
          ))}
        </span>
        <span
          className="absolute inset-y-0 left-0 overflow-hidden"
          style={{ width: `${(clamped / 5) * 100}%` }}
          aria-hidden
        >
          <span className="inline-flex">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={cn(starClass, "text-brand-500")} fill="currentColor" />
            ))}
          </span>
        </span>
      </span>
      {showValue && (
        <span className="text-xs font-medium text-fg-secondary">{clamped.toFixed(1)}</span>
      )}
      {count !== undefined && count > 0 && (
        <span className="text-xs text-fg-muted">({count})</span>
      )}
    </span>
  );
}
