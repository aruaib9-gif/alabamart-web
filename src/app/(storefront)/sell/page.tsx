import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  Banknote,
  CheckCircle2,
  Megaphone,
  Store,
  Truck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = {
  title: "Sell on Alaba Marketplace",
  description:
    "Reach buyers across Nigeria. No listing fees, fast payouts, and delivery handled for you.",
};

const benefits = [
  {
    icon: Store,
    title: "Your own storefront",
    copy: "A branded store page with your logo, banners and full catalogue.",
  },
  {
    icon: Banknote,
    title: "Fast, split payouts",
    copy: "Paystack splits each payment automatically — your share lands in your account.",
  },
  {
    icon: Truck,
    title: "Delivery handled",
    copy: "Our partner network collects from Alaba and delivers nationwide.",
  },
  {
    icon: BarChart3,
    title: "Real sales data",
    copy: "Orders, revenue and stock health in one seller dashboard.",
  },
  {
    icon: Megaphone,
    title: "Boost your listings",
    copy: "Pay to feature products on the home page and category pages.",
  },
  {
    icon: CheckCircle2,
    title: "Verified badge",
    copy: "Buyers trust vetted sellers — verification lifts conversion.",
  },
];

const steps = [
  ["Register your business", "Submit your business details and ID. Takes about 10 minutes."],
  ["Get verified", "Our team reviews your documents, usually within 2 working days."],
  ["List your products", "Add products one by one, or bulk-upload a spreadsheet."],
  ["Start selling", "Orders arrive in your dashboard. We handle payment and delivery."],
];

const ways = [
  {
    href: "/sell/store",
    icon: Store,
    title: "Open a store",
    copy: "For registered businesses and market traders. Your own storefront, catalogue and payouts.",
    cta: "Apply for a store",
  },
  {
    href: "/sell/individual",
    icon: User,
    title: "Sell as an individual",
    copy: "No company registration? Apply as an individual reseller.",
    cta: "Apply as an individual",
  },
];

export default function SellPage() {
  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Sell on Alaba Marketplace" }]}
      />

      <section className="overflow-hidden rounded-lg bg-gradient-to-br from-brand-500 via-brand-600 to-plum-700 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Sell to the whole of Nigeria from Alaba
          </h1>
          <p className="mt-4 text-base text-white/85 sm:text-lg">
            Thousands of buyers search Alaba Marketplace every day for phones, electronics and home
            goods. List your stock, and we handle payments, delivery and customer support.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-white text-brand-700 hover:bg-white/90">
              <Link href="/sell/store">Start selling</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white text-white hover:bg-white/10"
            >
              <Link href="/contact">Talk to our team</Link>
            </Button>
          </div>
          <p className="mt-5 text-sm text-white/70">
            No listing fees. You pay a 5% commission only when you make a sale.
          </p>
        </div>
      </section>

      <section id="join" className="mt-6 scroll-mt-24">
        <h2 className="text-xl font-bold text-fg">Choose how you&apos;ll join</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {ways.map(({ href, icon: Icon, title, copy, cta }) => (
            <li key={href}>
              <Link href={href} className="group block h-full">
                <Card className="h-full transition-colors group-hover:border-brand-300">
                  <CardContent className="flex h-full flex-col">
                    <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-3 text-sm font-bold text-fg">{title}</h3>
                    <p className="mt-1 flex-1 text-sm text-fg-muted">{copy}</p>
                    <span className="mt-3 text-sm font-semibold text-brand-600 group-hover:underline">{cta} →</span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold text-fg">Why sell with us</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ icon: Icon, title, copy }) => (
            <li key={title}>
              <Card className="h-full">
                <CardContent>
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-fg">{title}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{copy}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold text-fg">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, copy], i) => (
            <li key={title}>
              <Card className="h-full">
                <CardContent>
                  <span className="grid size-8 place-items-center rounded-full bg-plum-700 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-fg">{title}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{copy}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-6">
        <div>
          <h2 className="text-lg font-bold text-fg">Already registered?</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Sign in to manage your products, orders and payouts.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/seller">Open seller centre</Link>
        </Button>
      </section>
    </div>
  );
}
