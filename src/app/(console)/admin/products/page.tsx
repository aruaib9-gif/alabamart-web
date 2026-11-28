import type { Metadata } from "next";
import { AdminProductsTable } from "@/components/console/admin/products-table";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default function AdminProductsPage() {
  return <AdminProductsTable />;
}
