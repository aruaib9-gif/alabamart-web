import type { Metadata } from "next";
import { SellerDashboard } from "@/components/console/seller/dashboard";

export const metadata: Metadata = {
  title: "Seller dashboard",
  robots: { index: false, follow: false },
};

export default function SellerDashboardPage() {
  return <SellerDashboard />;
}
