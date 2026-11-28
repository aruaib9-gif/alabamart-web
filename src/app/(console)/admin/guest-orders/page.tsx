import type { Metadata } from "next";
import { AdminGuestOrders } from "@/components/console/admin/guest-orders";

export const metadata: Metadata = {
  title: "Guest orders",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminGuestOrders />;
}
