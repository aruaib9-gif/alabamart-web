import type { Metadata } from "next";
import { AdminNewsView } from "@/components/console/admin/news-view";

export const metadata: Metadata = {
  title: "News & blog",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminNewsView />;
}
