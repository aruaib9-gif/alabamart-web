import type { Metadata } from "next";
import { AdminInvoiceView } from "@/components/console/admin/invoices";

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminInvoiceView id={id} />;
}
