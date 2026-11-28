import type { Metadata } from "next";
import { AdminGuestOrderDetail } from "@/components/console/admin/guest-orders";

export const metadata: Metadata = {
  title: "Guest order",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminGuestOrderDetail id={id} />;
}
