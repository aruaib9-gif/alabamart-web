import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { IndividualSellerForm } from "@/components/onboarding/partner-forms";

export const metadata: Metadata = {
  title: "Sell as an individual",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Sell", href: "/sell" }, { label: "Sell as an individual" }]}
      />
      <div className="mx-auto mb-6 max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-fg">Sell as an individual</h1>
        <p className="mt-1 text-sm text-fg-muted">
          For sellers without a registered business. We review every application.{" "}
          <Link href="/sell#join" className="font-medium text-brand-600 hover:underline">
            Other ways to join
          </Link>
        </p>
      </div>
      <IndividualSellerForm />
    </div>
  );
}
