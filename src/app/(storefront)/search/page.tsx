import { Suspense } from "react";
import type { Metadata } from "next";
import { ResultsView } from "@/components/search/results-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { catalogSafe } from "@/lib/api";
import { allSubCategories } from "@/lib/api/catalog";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `${q} — search results` : "Search",
    description: q
      ? `Shop ${q} from verified sellers on Alaba Marketplace. Nationwide delivery across Nigeria.`
      : "Search thousands of products on Alaba Marketplace.",
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const [settings, tree] = await Promise.all([
    catalogSafe.settings(),
    catalogSafe.categoryTree(),
  ]);

  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: q ? `Search: ${q}` : "Search" }]}
      />
      <Suspense fallback={<ProductGridSkeleton />}>
        <ResultsView
          heading={q ? `Results for "${q}"` : "All products"}
          query={q || undefined}
          subCategories={allSubCategories(tree)}
          mode={settings?.type === "multi" ? "multi" : "single"}
        />
      </Suspense>
    </div>
  );
}
