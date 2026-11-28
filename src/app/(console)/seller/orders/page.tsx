import type { Metadata } from "next";
import { SellerOrdersTable } from "@/components/console/seller/orders-table";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

export default function SellerOrdersPage() {
  return <SellerOrdersTable />;
}
