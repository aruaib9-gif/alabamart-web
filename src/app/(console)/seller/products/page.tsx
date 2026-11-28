import type { Metadata } from "next";
import { SellerProductsTable } from "@/components/console/seller/products-table";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default function SellerProductsPage() {
  return <SellerProductsTable />;
}
