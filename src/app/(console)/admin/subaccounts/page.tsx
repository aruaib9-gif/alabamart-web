import type { Metadata } from "next";
import { AdminSubaccountApprovals } from "@/components/console/admin/approvals";

export const metadata: Metadata = {
  title: "Subaccount approvals",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSubaccountApprovals />;
}
