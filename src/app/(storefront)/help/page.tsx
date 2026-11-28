import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/layout/static-page";

export const metadata: Metadata = {
  title: "Help centre",
  description: "Answers to common questions about ordering, delivery, payment and returns.",
};

const faqs = [
  {
    q: "How long does delivery take?",
    a: "Lagos deliveries arrive in 1–3 working days. Everywhere else in Nigeria takes 3–7 working days. You will see the exact charge at checkout once you enter your address.",
  },
  {
    q: "What payment methods do you accept?",
    a: "Payment is taken at checkout through Paystack — debit card, bank transfer or USSD. You are returned to the site automatically once the payment clears.",
  },
  {
    q: "Do I need an account to buy?",
    a: "No. You can check out as a guest with just your name, email, phone number and delivery address. An account only adds saved addresses and a full order history.",
  },
  {
    q: "How do returns work?",
    a: "Eligible items can be returned within 7 days of delivery if they are unused and in original packaging, or if the item is not as described. Start a return from your order in My Orders.",
  },
  {
    q: "How do I track my order?",
    a: "Use the reference from your confirmation email on the track-order page, or open My Orders if you have an account.",
  },
  {
    q: "Are the sellers verified?",
    a: "Yes. Every store is reviewed by our team before it can list, and we check business registration and identity documents.",
  },
];

export default function HelpPage() {
  return (
    <StaticPage
      title="Help centre"
      lead="The questions buyers ask us most."
      crumbs={[{ label: "Home", href: "/" }, { label: "Help" }]}
    >
      <dl className="space-y-5">
        {faqs.map(({ q, a }) => (
          <div key={q} className="rounded-lg border border-line bg-surface p-4">
            <dt className="text-sm font-bold text-fg">{q}</dt>
            <dd className="mt-1.5 text-sm text-fg-muted">{a}</dd>
          </div>
        ))}
      </dl>

      <p className="rounded-lg bg-surface-sunken p-4">
        Still stuck?{" "}
        <Link href="/contact" className="font-medium text-brand-600 hover:underline">
          Contact our support team
        </Link>{" "}
        — we reply within one working day.
      </p>
    </StaticPage>
  );
}
