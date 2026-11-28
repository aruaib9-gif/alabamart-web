import type { Metadata } from "next";
import { AdminBoostApprovals } from "@/components/console/admin/approvals";

export const metadata: Metadata = {
  title: "Boost approvals",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminBoostApprovals />;
}
