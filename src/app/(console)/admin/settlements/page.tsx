import type { Metadata } from "next";
import { AdminSettlementsView } from "@/components/console/admin/settlements-view";

export const metadata: Metadata = {
  title: "Settlements",
  robots: { index: false, follow: false },
};

export default function AdminSettlementsPage() {
  return <AdminSettlementsView />;
}
