import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Facebook,
  Hash,
  Instagram,
  Landmark,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Store,
  Truck,
} from "lucide-react";
import { Logo } from "./logo";

const PHONE_DISPLAY = "+234 911 735 6897";
const PHONE_DIGITS = "2349117356897";
const EMAIL = "info@alabamarketplace.ng";

/** Every link here resolves to a real page. */
const columns = [
  {
    title: "Help",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "Track my order", href: "/track-order" },
      { label: "Delivery & returns", href: "/help" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Shop",
    links: [
      { label: "All categories", href: "/categories" },
      { label: "Deals", href: "/deals" },
      { label: "All stores", href: "/stores" },
      { label: "About us", href: "/about" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Sell on Alaba Marketplace", href: "/sell" },
      { label: "Open a store", href: "/sell/store" },
      { label: "Sell as an individual", href: "/sell/individual" },
      { label: "Seller centre", href: "/seller" },
    ],
  },
];

const trust = [
  { icon: BadgeCheck, title: "Verified sellers", copy: "Every store is vetted before it can list" },
  { icon: Lock, title: "Secure payment", copy: "Card, bank transfer or USSD via Paystack" },
  { icon: Truck, title: "Nationwide delivery", copy: "Delivered to all 36 states" },
  { icon: RotateCcw, title: "Easy returns", copy: "7-day window on eligible items" },
];

/** The marketplace's own accounts (taken from the previous site). */
const socials = [
  { label: "Facebook", href: "https://www.facebook.com/share/1DDZ2hKrKk/", icon: <Facebook className="size-4" /> },
  { label: "Instagram", href: "https://www.instagram.com/alaba_marketplace", icon: <Instagram className="size-4" /> },
  { label: "TikTok", href: "https://www.tiktok.com/@alabamarketplace", icon: <TikTokIcon /> },
];

/** Card networks Paystack accepts; files and licence in /public/payment. */
const cardLogos = [
  { name: "Visa", src: "/payment/visa.svg" },
  { name: "Mastercard", src: "/payment/mastercard.svg" },
  { name: "Verve", src: "/payment/verve.svg" },
];

export function Footer() {
  return (
    <footer className="mt-12">
      {/* Trust strip */}
      <div className="border-y border-line bg-surface">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-5 py-6 lg:grid-cols-4">
          {trust.map(({ icon: Icon, title, copy }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-600">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-fg">{title}</span>
                <span className="block text-xs text-fg-muted">{copy}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Main footer: always dark, in both themes */}
      <div className="bg-ink-950 text-white/70">
        <div className="container-page py-10">
          {/* Quick actions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/sell/store"
              className="group flex items-center gap-4 rounded-xl bg-gradient-to-br from-brand-500 to-plum-700 px-5 py-4 text-white"
            >
              <Store className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Have something to sell?</span>
                <span className="block text-sm text-white/85">Open your store — no listing fees.</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href={`https://wa.me/${PHONE_DIGITS}`}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-white hover:bg-white/10"
            >
              <MessageCircle className="size-6 shrink-0 text-[#25D366]" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Need help with an order?</span>
                <span className="block text-sm text-white/70">Chat with us on WhatsApp, 8am–8pm daily.</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </a>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
            {/* Brand & contact */}
            <div>
              <Logo showTagline tone="inverse" />
              <p className="mt-4 max-w-sm text-sm leading-relaxed">
                Connecting buyers across Nigeria with verified sellers at Alaba International Market
                and beyond.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-brand-400" />
                  B439 Electronic Line, Alaba International Market, Lagos
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="size-4 shrink-0 text-brand-400" />
                  <a href={`tel:+${PHONE_DIGITS}`} className="hover:text-white">
                    {PHONE_DISPLAY}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="size-4 shrink-0 text-brand-400" />
                  <a href={`mailto:${EMAIL}`} className="hover:text-white">
                    {EMAIL}
                  </a>
                </li>
              </ul>
              <ul className="mt-6 flex gap-2" aria-label="Follow us">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={`Alaba Marketplace on ${s.label}`}
                      className="grid size-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-brand-500"
                    >
                      {s.icon}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Link columns: two-up on phones, three across from `sm` */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-3">
              {columns.map((col) => (
                <nav key={col.title} aria-label={col.title}>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white">{col.title}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link href={link.href} className="text-sm transition-colors hover:text-white">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10">
          <div className="container-page flex flex-col gap-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p>© {new Date().getFullYear()} Alaba Marketplace. All rights reserved.</p>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-white">
                Privacy
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5">
                <Lock className="size-3.5" /> Secured by Paystack
              </span>
              <ul className="flex items-center gap-1.5" aria-label="Accepted payment methods">
                {cardLogos.map((c) => (
                  <li key={c.name}>
                    {/* Card-shaped marks (750×471), shown at a consistent height. */}
                    <Image src={c.src} alt={c.name} title={c.name} width={40} height={25} unoptimized className="h-[25px] w-10 rounded-[3px] ring-1 ring-white/15" />
                  </li>
                ))}
                {[
                  { label: "Bank transfer", icon: Landmark },
                  { label: "USSD", icon: Hash },
                ].map(({ label, icon: Icon }) => (
                  <li
                    key={label}
                    title={label}
                    className="flex h-[25px] items-center gap-1 rounded-[3px] bg-white/10 px-2 font-medium text-white/85"
                  >
                    <Icon className="size-3" aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
              <a
                href="#"
                className="ml-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-medium text-white hover:bg-white/20"
              >
                <ArrowUp className="size-3.5" /> Top
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** lucide has no TikTok mark; a small inline version of the note glyph. */
function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.2v12.4a2.6 2.6 0 1 1-2.6-2.6c.27 0 .53.04.78.12V9.6a5.8 5.8 0 0 0-.78-.05 5.85 5.85 0 1 0 5.85 5.85V9.1a7.5 7.5 0 0 0 4.4 1.4V7.3a4.3 4.3 0 0 1-3.35-1.5Z" />
    </svg>
  );
}
