"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, "0");
}

/** Milliseconds from now until the end of the coming Sunday, local time. */
function msToWeekendEnd(): number {
  const now = new Date();
  const end = new Date(now);
  end.setDate(now.getDate() + ((7 - now.getDay()) % 7));
  end.setHours(23, 59, 59, 999);
  return end.getTime() - now.getTime();
}

/** Milliseconds from now until midnight tonight, local time. */
function msToMidnight(): number {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return end.getTime() - now.getTime();
}

/**
 * A ticking countdown. The clock only starts after mount, so the server and
 * the first client render agree — no hydration mismatch, no flash.
 */
export function Countdown({
  until = "midnight",
  tone = "dark",
  size = "md",
  className,
}: {
  until?: "midnight" | "weekend";
  /** `dark` chips sit on light surfaces, `light` chips on coloured bands. */
  tone?: "dark" | "light";
  size?: "sm" | "md";
  className?: string;
}) {
  const compute = until === "weekend" ? msToWeekendEnd : msToMidnight;
  const [ms, setMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    setMs(compute());
    const id = window.setInterval(() => setMs(compute()), 1000);
    return () => window.clearInterval(id);
  }, [compute]);

  const total = Math.max(0, ms ?? 0);
  const days = Math.floor(total / 86_400_000);
  const hours = Math.floor(total / 3_600_000) % 24;
  const minutes = Math.floor(total / 60_000) % 60;
  const seconds = Math.floor(total / 1000) % 60;

  const parts: Array<[string, number]> = days
    ? [
        ["d", days],
        ["h", hours],
        ["m", minutes],
      ]
    : [
        ["h", hours],
        ["m", minutes],
        ["s", seconds],
      ];

  const chip = cn(
    "grid place-items-center rounded-md font-bold tabular-nums",
    size === "sm" ? "min-w-7 px-1 py-0.5 text-xs" : "min-w-9 px-1.5 py-1 text-sm",
    tone === "light" ? "bg-white/20 text-white" : "bg-ink-900 text-white",
  );

  return (
    <div
      className={cn("flex items-center gap-1", className)}
      aria-label={ms === null ? "Loading countdown" : "Time remaining"}
      suppressHydrationWarning
    >
      {parts.map(([unit, value]) => (
        <React.Fragment key={unit}>
          <span className={chip}>{ms === null ? "––" : pad(value)}</span>
          <span
            className={cn(
              "text-2xs font-semibold",
              tone === "light" ? "text-white/70" : "text-fg-muted",
            )}
          >
            {unit}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}
