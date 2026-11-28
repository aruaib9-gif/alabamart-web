import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderForm } from "@/components/order/track-order-form";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Enter your order reference to see where your Alaba Marketplace delivery is.",
};

export default function TrackOrderPage() {
  return (
    <div className="container-page max-w-2xl py-6">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Track order" }]}
      />
      <h1 className="text-xl font-bold text-fg">Track your order</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Enter the reference from your confirmation email. No account needed.
      </p>
      <Suspense fallback={<Skeleton className="mt-6 h-40 w-full rounded-lg" />}>
        <TrackOrderForm />
      </Suspense>
    </div>
  );
}
