import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Flame, LayoutGrid, Sparkles, TrendingUp, Zap } from "lucide-react";
import { HeroStage } from "@/components/home/hero-stage";
import { CategoryExplorer } from "@/components/home/category-explorer";
import { SectionBand, HomeSection } from "@/components/home/section-band";
import { Countdown } from "@/components/home/countdown";
import { DealRail } from "@/components/home/deal-rail";
import { Rail } from "@/components/home/rail";
import { TrendingTile } from "@/components/home/trending-rail";
import { ProductGrid } from "@/components/product/product-grid";
import { Button } from "@/components/ui/button";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { catalogSafe } from "@/lib/api";
import type { ProductSummary } from "@/types/domain";
import { inStockOnly } from "@/lib/utils/product";

export const revalidate = 120;

/* ── Deal zone ───────────────────────────────────────────────────────────
 * Two boosted positions share one fetch and one Suspense boundary: flash
 * deals on a dark band so the savings read loudly, then a ranked trending
 * strip on the page surface so the contrast does not become wallpaper.
 */
async function DealZone() {
  const [flash, trending] = await Promise.all([
    catalogSafe.featuredByPosition(1, 12),
    catalogSafe.featuredByPosition(2, 12),
  ]);

  const flashItems = inStockOnly(flash?.items ?? []);
  const trendingItems = inStockOnly(trending?.items ?? []);

  if (flashItems.length === 0 && trendingItems.length === 0) return null;

  return (
    <>
      {flashItems.length > 0 && (
        <HomeSection className="pb-0">
          <div className="relative isolate overflow-hidden rounded-2xl bg-ink-950 p-4 ring-1 ring-white/10 sm:p-6">
            <span
              aria-hidden
              className="animate-drift pointer-events-none absolute -top-24 -left-16 -z-10 size-72 rounded-full bg-brand-500/30 blur-3xl"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-20 -bottom-28 -z-10 size-72 rounded-full bg-plum-700/40 blur-3xl"
            />

            <SectionBand
              tone="inverse"
              icon={Zap}
              eyebrow="Prices reset at midnight"
              title="Flash deals"
              href="/deals"
              hrefLabel="All deals"
              className="mb-5"
              action={
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-semibold tracking-wide text-white/60 uppercase">
                    Ends in
                  </span>
                  <Countdown tone="light" />
                </div>
              }
            />
            <DealRail products={flashItems} />
          </div>
        </HomeSection>
      )}

      {trendingItems.length > 0 && (
        <HomeSection>
          <SectionBand
            icon={TrendingUp}
            eyebrow="Moving fast"
            title="Trending now"
            subtitle="What Nigeria is buying today"
            href="/search?sort=newest"
            className="mb-4"
          />
          <Rail ariaLabel="Trending products">
            {trendingItems.map((p, i) => (
              <TrendingTile key={`${p.pid}-${i}`} product={p} rank={i + 1} />
            ))}
          </Rail>
        </HomeSection>
      )}
    </>
  );
}

async function MainFeed() {
  const feed = await catalogSafe.feed({ page: 1, take: 48 });
  const products: ProductSummary[] = feed?.items ?? [];

  return (
    <HomeSection>
      <SectionBand
        icon={Sparkles}
        eyebrow="Fresh every visit"
        title="Just for you"
        subtitle={
          feed
            ? `${feed.totalItems.toLocaleString("en-NG")} products from verified sellers`
            : undefined
        }
        href="/search"
        hrefLabel="Browse all"
        className="mb-4"
      />
      <ProductGrid products={products} priorityCount={6} />
      {feed && feed.hasNextPage && (
        <div className="mt-7 flex flex-col items-center gap-2">
          <Button asChild size="lg" variant="outline" className="rounded-full px-7">
            <Link href="/search">
              See more products <ArrowRight className="size-4" />
            </Link>
          </Button>
          <p className="text-xs text-fg-muted">
            Showing {products.length} of {feed.totalItems.toLocaleString("en-NG")}
          </p>
        </div>
      )}
    </HomeSection>
  );
}

export default async function HomePage() {
  const [banners, categories] = await Promise.all([
    catalogSafe.banners(),
    catalogSafe.categoryTree(),
  ]);

  const visibleBanners = (banners ?? []).filter((b) => b.status).slice(0, 6);

  return (
    <div className="pb-6">
      <HeroStage banners={visibleBanners} />

      {categories.length > 0 && (
        <HomeSection>
          <SectionBand
            icon={LayoutGrid}
            eyebrow={`${categories.length} lines, one market`}
            title="Shop by category"
            subtitle="Pick a line to see what sits under it"
            href="/categories"
            hrefLabel="All categories"
            className="mb-4"
          />
          <CategoryExplorer categories={categories} />
        </HomeSection>
      )}

      <Suspense
        fallback={
          <HomeSection>
            <div className="rounded-2xl bg-ink-950 p-4 sm:p-6">
              <Skeleton className="mb-5 h-10 w-56 bg-white/10" />
              <div className="flex gap-3 overflow-hidden">
                {Array.from({ length: 7 }, (_, i) => (
                  <Skeleton key={i} className="h-60 w-44 shrink-0 rounded-xl bg-white/10" />
                ))}
              </div>
            </div>
          </HomeSection>
        }
      >
        <DealZone />
      </Suspense>

      <Suspense
        fallback={
          <HomeSection>
            <Skeleton className="mb-4 h-10 w-44" />
            <ProductGridSkeleton count={12} />
          </HomeSection>
        }
      >
        <MainFeed />
      </Suspense>

      {/* A closing invitation rather than a dead end at the bottom of the feed. */}
      <HomeSection className="pt-0">
        <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-plum-700 via-plum-800 to-ink-900 px-6 py-8 text-center sm:px-10 sm:py-10">
          <span
            aria-hidden
            className="animate-drift pointer-events-none absolute -top-20 left-1/2 -z-10 size-64 -translate-x-1/2 rounded-full bg-brand-500/30 blur-3xl"
          />
          <Flame className="mx-auto size-7 text-brand-400" />
          <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
            Can&apos;t find it? It is probably in Alaba.
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/75">
            Thousands of traders list here every week. Tell us what you are looking for and we
            will point you to a verified seller.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full px-6">
              <Link href="/search">Browse the catalogue</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/40 bg-transparent px-6 text-white hover:bg-white hover:text-ink-900"
            >
              <Link href="/contact">Ask our team</Link>
            </Button>
          </div>
        </div>
      </HomeSection>
    </div>
  );
}
