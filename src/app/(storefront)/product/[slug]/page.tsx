import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Store } from "lucide-react";
import { ProductGallery } from "@/components/product/product-gallery";
import { BuyBox } from "@/components/product/buy-box";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ProductRail } from "@/components/product/product-rail";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Rating } from "@/components/ui/rating";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { catalog, tryGet } from "@/lib/api";
import { isUsableImage, pidFromSlug, productImage, storeLogo } from "@/lib/utils/product";
import { stripHtml, truncate } from "@/lib/utils";
import type { ProductDetail } from "@/types/domain";
import { ProductReviews } from "@/components/reviews/product-reviews";
import { inStockOnly } from "@/lib/utils/product";

export const revalidate = 120;

async function loadProduct(slug: string): Promise<ProductDetail | null> {
  return tryGet(() => catalog.product(pidFromSlug(slug)), "product");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Product not found" };

  const description = truncate(stripHtml(product.description) || product.title, 155);
  return {
    title: product.title || product.name,
    description,
    openGraph: {
      title: product.title || product.name,
      description,
      images: isUsableImage(product.image) ? [{ url: product.image as string }] : undefined,
      type: "website",
    },
  };
}

async function RelatedProducts({ categoryId, excludePid }: { categoryId: number; excludePid: string }) {
  const related = await tryGet(() => catalog.related(categoryId, 12), "related");
  const items = inStockOnly(related?.items ?? []).filter((p) => p.pid !== excludePid);
  if (items.length === 0) return null;

  return (
    <Section title="You may also like">
      <ProductRail products={items} />
    </Section>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();

  const gallery = [
    product.image,
    ...(product.productImages ?? []).map((i) => i.url),
  ].filter(isUsableImage) as string[];

  const storeName = product.storeDetails?.store_name;
  const categoryName = product.categoryName?.name;
  const subCategoryName = product.subCategoryName?.name;

  // Structured data so the listing can surface in Google Shopping results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title || product.name,
    image: gallery,
    description: stripHtml(product.description),
    sku: product.sku ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: product.price,
      availability:
        product.unit > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(product.totalReviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.averageRating,
            reviewCount: product.totalReviews,
          },
        }
      : {}),
  };

  return (
    <div className="container-page space-y-4 py-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          ...(categoryName ? [{ label: categoryName, href: "/categories" }] : []),
          { label: truncate(product.title || product.name, 50) },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_280px]">
        <div className="rounded-lg border border-line bg-surface p-4">
          <ProductGallery images={gallery} alt={product.title || product.name} />
        </div>

        <div className="rounded-lg border border-line bg-surface p-5">
          <h1 className="text-lg font-bold leading-snug text-fg lg:text-xl">
            {product.title || product.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {product.brand && (
              <span className="text-fg-muted">
                Brand: <span className="font-medium text-brand-600">{product.brand}</span>
              </span>
            )}
            <a href="#reviews" className="hover:underline">
              {product.totalReviews > 0 ? (
                <Rating value={product.averageRating} count={product.totalReviews} showValue />
              ) : (
                <span className="text-xs text-fg-muted">No reviews yet</span>
              )}
            </a>
            {product.sku && <span className="text-xs text-fg-muted">SKU: {product.sku}</span>}
          </div>

          <hr className="my-5 border-line" />

          <BuyBox product={product} />
        </div>

        {/* Seller column */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-line bg-surface p-4">
            <h2 className="mb-3 text-sm font-bold text-fg">Sold by</h2>
            <div className="flex items-center gap-3">
              <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-line">
                <Image
                  src={storeLogo(product.storeDetails?.logo_upload)}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fg">
                  {storeName ?? "Alaba Marketplace seller"}
                </p>
                {product.storeDetails?.averageRating ? (
                  <Rating value={product.storeDetails.averageRating} size="xs" showValue />
                ) : (
                  <p className="text-xs text-fg-muted">New seller</p>
                )}
              </div>
            </div>
            {product.storeDetails?.slug && (
              <Button asChild variant="outline" size="sm" block className="mt-4">
                <Link href={`/store/${product.storeDetails.slug}`}>
                  <Store className="size-4" /> Visit store
                </Link>
              </Button>
            )}
          </div>

          <div className="rounded-lg border border-line bg-surface p-4 text-sm">
            <h2 className="mb-2 text-sm font-bold text-fg">Product details</h2>
            <dl className="space-y-1.5 text-xs">
              {[
                ["Category", categoryName],
                ["Sub-category", subCategoryName],
                ["Manufacturer", product.manufacture],
                ["Weight", product.product_weight ? `${product.product_weight} kg` : null],
                ["Barcode", product.bar_code],
              ]
                .filter(([, v]) => Boolean(v))
                .map(([label, value]) => (
                  <div key={label as string} className="flex justify-between gap-3">
                    <dt className="text-fg-muted">{label}</dt>
                    <dd className="text-right font-medium text-fg">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </aside>
      </div>

      {(product.description || product.specifications) && (
        <Section title="Description & specifications">
          {product.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-fg-secondary">
              {stripHtml(product.description)}
            </p>
          )}
          {product.specifications && (
            <>
              <h3 className="mb-2 mt-5 text-sm font-semibold text-fg">Specifications</h3>
              <p className="text-sm leading-relaxed text-fg-secondary">
                {stripHtml(product.specifications)}
              </p>
            </>
          )}
        </Section>
      )}

      <ProductReviews
        pid={product.pid}
        productId={product._id}
        storeId={product.store_id}
        averageRating={product.averageRating}
        totalReviews={product.totalReviews}
      />

      {product.category && (
        <Suspense fallback={<Skeleton className="h-64 w-full rounded-lg" />}>
          <RelatedProducts categoryId={Number(product.category)} excludePid={product.pid} />
        </Suspense>
      )}

      <RecentlyViewed
        current={{
          pid: product.pid,
          slug: product.slug,
          title: product.title || product.name,
          image: productImage(product),
          price: product.price,
        }}
      />
    </div>
  );
}
