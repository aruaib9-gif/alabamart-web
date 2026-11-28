import type { Metadata } from "next";
import { AdminSettlementAudit } from "@/components/console/admin/settlements-view";

export const metadata: Metadata = {
  title: "Settlement audit",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSettlementAudit />;
}
