import type { Metadata } from "next";
import { AdminInvoiceForm } from "@/components/console/admin/invoices";

export const metadata: Metadata = {
  title: "Edit invoice",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminInvoiceForm id={id} />;
}
