import type { Metadata } from "next";
import { AdminSellerDetail } from "@/components/console/admin/seller-detail";

export const metadata: Metadata = {
  title: "Store",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminSellerDetail id={id} />;
}
