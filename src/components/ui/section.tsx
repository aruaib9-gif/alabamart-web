import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** The repeating "titled band" the storefront is built from. */
export function Section({
  title,
  subtitle,
  href,
  hrefLabel = "See all",
  accent,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  /** Renders the header as a coloured bar, the way deal rails do. */
  accent?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg bg-surface", className)}>
      <header
        className={cn(
          "flex items-center justify-between gap-4 px-4 py-3",
          accent ? "bg-brand-500 text-white" : "border-b border-line",
        )}
      >
        <div className="min-w-0">
          <h2
            className={cn(
              "truncate text-base font-bold tracking-tight",
              accent ? "text-white" : "text-fg",
            )}
          >
            {title}
          </h2>
          {subtitle && (
            <p className={cn("truncate text-xs", accent ? "text-white/80" : "text-fg-muted")}>
              {subtitle}
            </p>
          )}
        </div>
        {href && (
          <Link
            href={href}
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold",
              accent ? "text-white hover:underline" : "text-brand-600 hover:text-brand-700",
            )}
          >
            {hrefLabel}
            <ChevronRight className="size-4" />
          </Link>
        )}
      </header>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}
