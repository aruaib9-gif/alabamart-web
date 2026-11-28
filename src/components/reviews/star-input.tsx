"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Five tappable stars, keyboard-operable as a radio group. */
export function StarInput({
  value,
  onChange,
  size = "md",
  label = "Your rating",
}: {
  value: number;
  onChange: (value: number) => void;
  size?: "md" | "lg";
  label?: string;
}) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  const icon = size === "lg" ? "size-8" : "size-6";
  return (
    <div className="flex items-center gap-3">
      <div role="radiogroup" aria-label={label} className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n === 1 ? "" : "s"} — ${RATING_WORDS[n]}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") onChange(Math.min(5, (value || 0) + 1));
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") onChange(Math.max(1, (value || 1) - 1));
            }}
            className="rounded p-0.5 focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <Star
              className={cn(icon, n <= shown ? "text-[#f5a623]" : "text-ink-300")}
              fill="currentColor"
            />
          </button>
        ))}
      </div>
      <span className="min-w-20 text-sm font-medium text-fg-secondary">{RATING_WORDS[shown] ?? ""}</span>
    </div>
  );
}
