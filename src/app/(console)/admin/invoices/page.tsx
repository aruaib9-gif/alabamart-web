import type { Metadata } from "next";
import { AdminInvoices } from "@/components/console/admin/invoices";

export const metadata: Metadata = {
  title: "Invoices",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminInvoices />;
}
