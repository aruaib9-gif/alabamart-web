import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "Alaba Marketplace";

/**
 * The brand lockup: the Alaba Marketplace mark plus the wordmark.
 *
 * The mark is the app's real logo (`new-logo.jpeg` in the previous build) —
 * a JPEG with a baked-in orange gradient, so it is rendered as a rounded
 * tile the way the old header did rather than floated on the page
 * background. It needs no dark-mode variant for that reason.
 */
export function Logo({
  className,
  href = "/",
  tone = "brand",
  showTagline = false,
  size = "md",
}: {
  className?: string;
  href?: string;
  /** "inverse" is for dark/brand-coloured surfaces. */
  tone?: "brand" | "inverse";
  showTagline?: boolean;
  size?: "sm" | "md";
}) {
  const mark = size === "sm" ? 32 : 40;

  return (
    <Link
      href={href}
      className={cn("inline-flex shrink-0 items-center gap-2.5", className)}
      aria-label={`${SITE_NAME} home`}
    >
      <Image
        src="/brand/alaba-logo.jpg"
        alt=""
        width={mark}
        height={mark}
        priority
        className={cn(
          "shrink-0 rounded-lg",
          // The mark carries its own orange gradient, so it needs an edge to
          // read against a brand-coloured background.
          tone === "inverse" && "ring-1 ring-white/30",
        )}
        style={{ width: mark, height: mark }}
      />

      <span className="flex min-w-0 flex-col leading-tight">
        <span
          className={cn(
            "truncate font-extrabold tracking-tight",
            size === "sm" ? "text-sm" : "text-base",
            tone === "brand" ? "text-fg" : "text-white",
          )}
        >
          Alaba
          <span
            className={
              // On a brand-coloured surface the orange accent would vanish.
              tone === "brand" ? "text-brand-500" : "text-white/75"
            }
          >
            {" "}
            Marketplace
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              // Hidden on narrow screens, as in the previous build.
              "hidden truncate text-[11px] font-medium sm:block",
              tone === "brand" ? "text-fg-muted" : "text-white/70",
            )}
          >
            Shop smarter. Sell faster.
          </span>
        )}
      </span>
    </Link>
  );
}
