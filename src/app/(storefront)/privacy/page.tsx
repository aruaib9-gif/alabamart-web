import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/static-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Alaba Marketplace collects, uses and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <StaticPage
      title="Privacy policy"
      lead="Last updated 13 November 2026."
      crumbs={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
    >
      <h2>What we collect</h2>
      <ul>
        <li>Account details: your name, email address and phone number.</li>
        <li>Delivery details: the addresses you save or enter at checkout.</li>
        <li>Order history: what you bought, when, and from which seller.</li>
        <li>Technical data: device, browser and IP address, for security and analytics.</li>
      </ul>
      <p>
        We do not store card numbers. Card payments are handled entirely by Paystack, who are
        PCI-DSS certified.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To process and deliver your orders.</li>
        <li>To let the seller fulfil your order — they see your name, phone and address.</li>
        <li>To send order updates and, if you opt in, marketing messages.</li>
        <li>To detect fraud and keep the marketplace safe.</li>
      </ul>

      <h2>Who we share it with</h2>
      <p>
        Sellers (for fulfilment only), delivery partners, and our payment processor. We do not
        sell your personal data.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Order records are kept for seven years to meet tax and accounting obligations. You can
        ask us to delete your account at any time; we will remove what we are not required to
        keep.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the Nigeria Data Protection Act you may request a copy of your data, ask us to
        correct it, or ask us to delete it. Email{" "}
        <a href="mailto:privacy@alabamart.ng" className="text-brand-600 hover:underline">
          privacy@alabamart.ng
        </a>
        .
      </p>

      <h2>Cookies</h2>
      <p>
        We use cookies to keep you signed in, remember your cart, and understand how the site
        is used. You can block cookies in your browser, though parts of the site will stop
        working.
      </p>
    </StaticPage>
  );
}
