import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The landing page's repeating header. Every home section uses it, so the
 * page reads as one system: an icon chip, a title with an optional eyebrow,
 * and a trailing "see all" affordance that moves on hover.
 */
export function SectionBand({
  icon: Icon,
  eyebrow,
  title,
  subtitle,
  href,
  hrefLabel = "See all",
  tone = "default",
  action,
  className,
}: {
  icon?: LucideIcon;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  /** `inverse` is for headers sitting on a dark or coloured band. */
  tone?: "default" | "inverse";
  /** Rendered between the title and the link — a countdown, a filter, a count. */
  action?: React.ReactNode;
  className?: string;
}) {
  const inverse = tone === "inverse";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}>
      {Icon && (
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            inverse ? "bg-white/15 text-white" : "bg-brand-50 text-brand-600",
          )}
        >
          <Icon className="size-5" />
        </span>
      )}

      {/* `basis-56` makes the trailing link wrap below on narrow screens
          instead of squeezing the title into an ellipsis. */}
      <div className="min-w-0 flex-1 basis-56">
        {eyebrow && (
          <p
            className={cn(
              "text-2xs font-bold tracking-[0.14em] uppercase",
              inverse ? "text-white/70" : "text-brand-600",
            )}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={cn(
            "truncate text-lg font-bold tracking-tight sm:text-xl",
            inverse ? "text-white" : "text-fg",
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p className={cn("truncate text-xs sm:text-sm", inverse ? "text-white/75" : "text-fg-muted")}>
            {subtitle}
          </p>
        )}
      </div>

      {action}

      {href && (
        <Link
          href={href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
            inverse
              ? "border-white/30 text-white hover:bg-white hover:text-ink-900"
              : "border-line-strong text-fg-secondary hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700",
          )}
        >
          {hrefLabel}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Standard vertical rhythm for a home section. */
export function HomeSection({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={cn("container-page py-7 sm:py-9", className)}>{children}</section>;
}
