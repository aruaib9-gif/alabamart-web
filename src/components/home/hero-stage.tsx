import { BadgeCheck, Headphones, Lock, RotateCcw, Truck } from "lucide-react";
import { HeroCarousel } from "./hero-carousel";
import { PromoCards } from "./promo-cards";
import type { Banner } from "@/types/domain";

const promises = [
  { icon: Truck, label: "Nationwide delivery", detail: "All 36 states, 2–7 days" },
  { icon: BadgeCheck, label: "Verified sellers", detail: "Vetted before listing" },
  { icon: Lock, label: "Secure payment", detail: "Card, transfer or USSD" },
  { icon: RotateCcw, label: "7-day returns", detail: "On eligible items" },
  { icon: Headphones, label: "Support 7 days", detail: "8am–8pm, phone & WhatsApp" },
];

/**
 * The welcome deck: banners, the three standing offers and the promises that
 * make a first-time buyer comfortable — all on one tinted band so the page
 * opens with a clear "you are here" zone before the shopping grid starts.
 */
export function HeroStage({ banners }: { banners: Banner[] }) {
  return (
    <section className="hero-stage relative isolate overflow-hidden border-b border-line">
      <div aria-hidden className="stage-grid pointer-events-none absolute inset-0 -z-10" />

      <div className="container-page space-y-4 py-4 sm:py-6">
        <HeroCarousel banners={banners} />
        <PromoCards />

        {/* Promises. A rail on phones, a single evenly spread row above that. */}
        <ul className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {promises.map(({ icon: Icon, label, detail }) => (
            <li
              key={label}
              className="flex shrink-0 items-center gap-2.5 rounded-xl border border-line/80 bg-surface/70 px-3 py-2.5 backdrop-blur-sm sm:shrink"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-fg">{label}</span>
                <span className="block truncate text-2xs text-fg-muted">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
