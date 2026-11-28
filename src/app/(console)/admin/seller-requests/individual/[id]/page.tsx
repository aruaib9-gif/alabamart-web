import type { Metadata } from "next";
import { AdminIndividualSellerReview } from "@/components/console/admin/seller-requests";

export const metadata: Metadata = {
  title: "Seller application",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminIndividualSellerReview id={id} />;
}
