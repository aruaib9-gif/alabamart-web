import type { Metadata } from "next";
import { AdminEnquiriesView } from "@/components/console/admin/enquiries-view";

export const metadata: Metadata = {
  title: "Enquiries",
  robots: { index: false, follow: false },
};

export default function AdminEnquiriesPage() {
  return <AdminEnquiriesView />;
}
