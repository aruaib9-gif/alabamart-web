import type { Metadata } from "next";
import { PayoutsView } from "@/components/console/seller/payouts-view";

export const metadata: Metadata = {
  title: "Payouts",
  robots: { index: false, follow: false },
};

export default function SellerPayoutsPage() {
  return <PayoutsView />;
}
