import type { Metadata } from "next";
import { SettingsForm } from "@/components/account/settings-form";

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false, follow: false },
};

export default function AccountSettingsPage() {
  return <SettingsForm />;
}
