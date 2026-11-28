"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A horizontal strip that scrolls with the finger on touch and with arrows on
 * a pointer device. The arrows disable themselves at each end, so they never
 * promise a scroll that cannot happen.
 */
export function Rail({
  children,
  tone = "default",
  className,
  ariaLabel,
}: {
  children: React.ReactNode;
  /** `inverse` draws the controls for a dark band. */
  tone?: "default" | "inverse";
  className?: string;
  ariaLabel?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = React.useState(true);
  const [atEnd, setAtEnd] = React.useState(false);

  const sync = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    sync();
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sync]);

  function scrollBy(direction: -1 | 1) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: "smooth" });
  }

  const control = cn(
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full shadow-(--shadow-raised) transition lg:grid",
    tone === "inverse"
      ? "bg-white/90 text-ink-900 hover:bg-white"
      : "border border-line bg-surface text-fg hover:bg-surface-sunken",
    "disabled:pointer-events-none disabled:opacity-0",
  );

  return (
    <div className={cn("group/rail relative", className)}>
      <div
        ref={ref}
        onScroll={sync}
        aria-label={ariaLabel}
        className="scrollbar-none flex gap-3 overflow-x-auto scroll-smooth"
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => scrollBy(-1)}
        disabled={atStart}
        aria-label="Scroll left"
        className={cn(control, "-left-4")}
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        disabled={atEnd}
        aria-label="Scroll right"
        className={cn(control, "-right-4")}
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}
