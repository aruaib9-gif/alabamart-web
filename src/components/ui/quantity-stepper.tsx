"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  size = "md",
  className,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const btn = cn(
    "flex items-center justify-center text-fg transition-colors hover:bg-surface-sunken disabled:opacity-35 disabled:hover:bg-transparent",
    size === "sm" ? "size-7" : "size-9",
  );

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border border-line-strong bg-surface",
        className,
      )}
    >
      <button
        type="button"
        className={cn(btn, "rounded-l-md")}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className={size === "sm" ? "size-3" : "size-3.5"} />
      </button>
      <input
        type="number"
        className={cn(
          "border-x border-line-strong bg-transparent text-center text-sm font-medium text-fg focus:outline-none",
          size === "sm" ? "h-7 w-10" : "h-9 w-12",
        )}
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (!Number.isNaN(next)) onChange(clamp(next));
        }}
        aria-label="Quantity"
      />
      <button
        type="button"
        className={cn(btn, "rounded-r-md")}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className={size === "sm" ? "size-3" : "size-3.5"} />
      </button>
    </div>
  );
}
