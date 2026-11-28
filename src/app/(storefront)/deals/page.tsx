import type { Metadata } from "next";
import { Flame } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Section } from "@/components/ui/section";
import { EmptyState } from "@/components/ui/empty-state";
import { catalogSafe } from "@/lib/api";
import { pricing } from "@/lib/utils/product";
import { inStockOnly } from "@/lib/utils/product";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Deals & discounts",
  description: "Discounted phones, electronics and home goods from verified Alaba Marketplace sellers.",
};

export default async function DealsPage() {
  // Positions 1 and 4 are the boosted/discount slots; fall back to scanning
  // the feed for genuine markdowns when neither is populated.
  const [featured, discounted, feed] = await Promise.all([
    catalogSafe.featuredByPosition(1, 24),
    catalogSafe.featuredByPosition(4, 24),
    catalogSafe.feed({ page: 1, take: 48 }),
  ]);

  const boosted = inStockOnly([...(featured?.items ?? []), ...(discounted?.items ?? [])]);
  const markdowns = inStockOnly(feed?.items ?? []).filter((p) => pricing(p).discountPercent !== null);

  const hasAnything = boosted.length > 0 || markdowns.length > 0;

  return (
    <div className="container-page space-y-4 py-4">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Deals" }]} />

      <div className="flex items-center gap-3 rounded-lg bg-gradient-to-r from-(--color-deal) to-plum-700 px-5 py-6 text-white">
        <Flame className="size-8 shrink-0" />
        <div>
          <h1 className="text-xl font-bold">Deals & discounts</h1>
          <p className="text-sm text-white/85">
            Markdowns and featured offers from sellers across the marketplace.
          </p>
        </div>
      </div>

      {!hasAnything ? (
        <EmptyState
          icon={Flame}
          title="No active deals right now"
          description="Sellers run promotions regularly — check back soon, or browse the full catalogue."
        />
      ) : (
        <>
          {boosted.length > 0 && (
            <Section title="Featured offers" accent>
              <ProductGrid products={boosted} columns="wide" />
            </Section>
          )}
          {markdowns.length > 0 && (
            <Section title="Price drops" subtitle="Items currently below their list price">
              <ProductGrid products={markdowns} columns="wide" />
            </Section>
          )}
        </>
      )}
    </div>
  );
}
