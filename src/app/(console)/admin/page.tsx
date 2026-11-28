import type { Metadata } from "next";
import { AdminOverview } from "@/components/console/admin/overview";

export const metadata: Metadata = {
  title: "Admin overview",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminOverview />;
}
