import type { Metadata } from "next";
import { AdminUsersTable } from "@/components/console/admin/users-table";

export const metadata: Metadata = {
  title: "Users",
  robots: { index: false, follow: false },
};

export default function AdminUsersPage() {
  return <AdminUsersTable />;
}
