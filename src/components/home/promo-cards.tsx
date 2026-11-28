import Link from "next/link";
import { ArrowRight, Gift, Store, Zap } from "lucide-react";
import { Countdown } from "./countdown";

/**
 * The three standing offers under the hero. They replace the old flat promo
 * bars: one card per audience — the first-time buyer, the deal hunter, and
 * the seller — so each has room for a real value line and its own CTA.
 */
export function PromoCards() {
  return (
    // Phones get a snap rail so three full-height cards do not push the
    // catalogue below two screens; from `sm` they lay out as a grid.
    <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
      {/* First order */}
      <PromoCard
        href="/register"
        className="bg-gradient-to-br from-brand-500 via-brand-600 to-plum-700 text-white"
        cta="Claim offer"
        ctaClassName="bg-white text-brand-700 group-hover:bg-white/90"
      >
        <Glow className="bg-white/25" />
        <Chip className="bg-white/20 text-white">
          <Gift className="size-3.5" />
          New customer
        </Chip>
        <div className="mt-auto">
          <p className="text-2xl leading-tight font-extrabold tracking-tight sm:text-[1.75rem]">
            ₦2,000 off
          </p>
          <p className="mt-0.5 text-sm text-white/85">
            your first order over ₦25,000.
          </p>
        </div>
      </PromoCard>

      {/* Weekend rush */}
      <PromoCard
        href="/deals"
        className="bg-ink-950 text-white ring-1 ring-white/10"
        cta="Shop the deals"
        ctaClassName="bg-brand-500 text-white group-hover:bg-brand-400"
      >
        <Glow className="bg-brand-500/40" />
        <Chip className="bg-white/10 text-white">
          <Zap className="size-3.5 text-brand-400" />
          Weekend market rush
        </Chip>
        <div className="mt-auto">
          <p className="text-lg leading-tight font-bold">Extra savings on electronics</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-2xs font-semibold tracking-wide text-white/60 uppercase">
              Ends in
            </span>
            <Countdown until="weekend" tone="light" size="sm" />
          </div>
        </div>
      </PromoCard>

      {/* Sell */}
      <PromoCard
        href="/sell"
        className="border border-line bg-surface text-fg sm:col-span-2 lg:col-span-1"
        cta="Start selling"
        ctaClassName="bg-fg text-surface group-hover:opacity-90"
      >
        <Glow className="bg-brand-500/15" />
        <Chip className="bg-brand-50 text-brand-700">
          <Store className="size-3.5" />
          For sellers
        </Chip>
        <div className="mt-auto">
          <p className="text-lg leading-tight font-bold">Sell on Alaba Marketplace</p>
          <p className="mt-0.5 text-sm text-fg-muted">
            Reach buyers in all 36 states. No listing fees.
          </p>
        </div>
      </PromoCard>
    </div>
  );
}

function PromoCard({
  href,
  cta,
  className,
  ctaClassName,
  children,
}: {
  href: string;
  cta: string;
  className?: string;
  ctaClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`group relative isolate flex min-h-[9.5rem] w-[82%] shrink-0 snap-start flex-col gap-3 overflow-hidden rounded-2xl p-5 sm:w-auto sm:shrink shadow-(--shadow-card) transition-all duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 hover:shadow-(--shadow-raised) ${className ?? ""}`}
    >
      {children}
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${ctaClassName ?? ""}`}
      >
        {cta}
        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

/** Decorative light source; drifts slowly so the cards feel alive. */
function Glow({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`animate-drift pointer-events-none absolute -top-16 -right-12 -z-10 size-44 rounded-full blur-2xl ${className ?? ""}`}
    />
  );
}

function Chip({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-bold tracking-wide uppercase ${className ?? ""}`}
    >
      {children}
    </span>
  );
}
