import type { Metadata } from "next";
import { AdminUserDetail } from "@/components/console/admin/user-detail";

export const metadata: Metadata = {
  title: "User",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminUserDetail id={id} />;
}
