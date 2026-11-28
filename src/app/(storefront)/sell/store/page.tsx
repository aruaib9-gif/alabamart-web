import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { StoreApplicationForm } from "@/components/onboarding/store-application";

export const metadata: Metadata = {
  title: "Open your store",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Sell", href: "/sell" }, { label: "Open your store" }]}
      />
      <div className="mx-auto mb-6 max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-fg">Open your store</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Takes about 10 minutes. Have your CAC number, bank details and a photo of your ID ready.{" "}
          <Link href="/sell#join" className="font-medium text-brand-600 hover:underline">
            Other ways to join
          </Link>
        </p>
      </div>
      <StoreApplicationForm />
    </div>
  );
}
