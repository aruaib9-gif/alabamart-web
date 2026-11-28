import type { Metadata } from "next";
import { StoreSettings } from "@/components/console/seller/store-settings";

export const metadata: Metadata = {
  title: "Store settings",
  robots: { index: false, follow: false },
};

export default function SellerSettingsPage() {
  return <StoreSettings />;
}
