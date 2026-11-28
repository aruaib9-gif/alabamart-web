import type { Metadata } from "next";
import { AdminOrderDetail } from "@/components/console/admin/order-detail";

export const metadata: Metadata = {
  title: "Order",
  robots: { index: false, follow: false },
};

export default async function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const [{ orderId }, { id }] = await Promise.all([params, searchParams]);
  return <AdminOrderDetail orderId={orderId} numericId={id} />;
}
