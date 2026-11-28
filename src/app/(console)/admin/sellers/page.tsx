import type { Metadata } from "next";
import { AdminSellersTable } from "@/components/console/admin/sellers-table";

export const metadata: Metadata = {
  title: "Sellers & stores",
  robots: { index: false, follow: false },
};

export default function AdminSellersPage() {
  return <AdminSellersTable />;
}
