import type { Metadata } from "next";
import { AdminOrdersTable } from "@/components/console/admin/orders-table";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

export default function AdminOrdersPage() {
  return <AdminOrdersTable />;
}
