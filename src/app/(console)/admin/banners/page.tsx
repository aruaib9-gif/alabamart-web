import type { Metadata } from "next";
import { AdminBannersView } from "@/components/console/admin/banners-view";

export const metadata: Metadata = {
  title: "Banners",
  robots: { index: false, follow: false },
};

export default function AdminBannersPage() {
  return <AdminBannersView />;
}
