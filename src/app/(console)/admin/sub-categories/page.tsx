import type { Metadata } from "next";
import { AdminSubCategoriesView } from "@/components/console/admin/sub-categories-view";

export const metadata: Metadata = {
  title: "Sub-categories",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminSubCategoriesView />;
}
