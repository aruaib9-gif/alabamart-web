import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/static-page";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms that govern your use of Alaba Marketplace.",
};

export default function TermsPage() {
  return (
    <StaticPage
      title="Terms of service"
      lead="Last updated 13 November 2026."
      crumbs={[{ label: "Home", href: "/" }, { label: "Terms" }]}
    >
      <h2>1. Who we are</h2>
      <p>
        Alaba Marketplace operates an online marketplace connecting buyers with independent sellers. We
        are not the seller of the goods listed unless a listing states otherwise.
      </p>

      <h2>2. Your account</h2>
      <p>
        You are responsible for keeping your password secure and for activity under your
        account. Tell us immediately if you believe your account has been accessed without your
        permission.
      </p>

      <h2>3. Orders and payment</h2>
      <p>
        Placing an order is an offer to buy. The contract forms when the seller confirms it.
        Prices are in Nigerian naira and include applicable taxes unless stated. Payment is
        taken at checkout or on delivery, depending on the method you choose.
      </p>

      <h2>4. Delivery</h2>
      <p>
        Delivery estimates are estimates, not guarantees. Risk passes to you on delivery. If
        nobody is available to receive an order, the carrier will attempt redelivery or hold it
        for collection.
      </p>

      <h2>5. Returns and refunds</h2>
      <p>
        Eligible items may be returned within 7 days of delivery if unused and in their
        original packaging, or at any time if the item is faulty or materially different from
        its description. Refunds are issued to the original payment method.
      </p>

      <h2>6. Sellers</h2>
      <p>
        Sellers warrant that they have the right to sell the goods they list, that listings are
        accurate, and that they will fulfil confirmed orders. We may suspend or remove sellers
        who breach these terms.
      </p>

      <h2>7. Prohibited items</h2>
      <p>
        Counterfeit goods, stolen property, weapons, and anything illegal under Nigerian law
        may not be listed.
      </p>

      <h2>8. Liability</h2>
      <p>
        Nothing in these terms limits liability for death, personal injury or fraud. Otherwise
        our liability for any order is limited to the amount you paid for it.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update these terms. Material changes will be announced on the site before they
        take effect.
      </p>

      <h2>10. Governing law</h2>
      <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>
    </StaticPage>
  );
}
