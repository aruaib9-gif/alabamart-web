import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/static-page";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Alaba Marketplace connects buyers across Nigeria with verified sellers at Alaba International Market.",
};

export default function AboutPage() {
  return (
    <StaticPage
      title="About Alaba Marketplace"
      lead="Bringing West Africa's largest electronics market online."
      crumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
    >
      <p>
        Alaba International Market in Lagos is the largest electronics market in West Africa.
        Thousands of traders sell there every day, but reaching customers outside Lagos has
        always meant phone calls, deposits to strangers and no recourse when something goes
        wrong.
      </p>
      <p>
        Alaba Marketplace puts that market online with the protections buyers expect: every seller is
        verified before they can list, payment is held and split automatically, and delivery is
        tracked end to end.
      </p>

      <h2>What we do</h2>
      <ul>
        <li>Verify every seller&apos;s business registration and identity before approval.</li>
        <li>Process payments through Paystack, splitting each sale between seller and platform.</li>
        <li>Coordinate delivery partners covering all 36 states.</li>
        <li>Offer a 7-day return window on eligible items.</li>
      </ul>

      <h2>Where we are</h2>
      <p>
        Our office sits inside the market itself, at B439 Electronic Line, Alaba International
        Market, Ojo, Lagos.
      </p>
    </StaticPage>
  );
}
