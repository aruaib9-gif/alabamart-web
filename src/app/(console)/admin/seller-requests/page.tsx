import type { Metadata } from "next";
import { AdminSellerRequests } from "@/components/console/admin/seller-requests";

export const metadata: Metadata = {
  title: "Seller requests",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSellerRequests />;
}
