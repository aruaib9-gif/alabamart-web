import type { Metadata } from "next";
import { AdminSettingsView } from "@/components/console/admin/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSettingsView />;
}
