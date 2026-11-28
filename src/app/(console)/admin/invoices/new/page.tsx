import type { Metadata } from "next";
import { AdminInvoiceForm } from "@/components/console/admin/invoices";

export const metadata: Metadata = {
  title: "New invoice",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminInvoiceForm />;
}
