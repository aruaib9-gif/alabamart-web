import type { Metadata } from "next";
import { SellerInsights } from "@/components/console/seller/insights";

export const metadata: Metadata = {
  title: "Insights",
  robots: { index: false, follow: false },
};

export default function SellerInsightsPage() {
  return <SellerInsights />;
}
