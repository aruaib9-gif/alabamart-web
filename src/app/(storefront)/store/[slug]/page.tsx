import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, Package, Star } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Rating } from "@/components/ui/rating";
import { Badge } from "@/components/ui/badge";
import { Section } from "@/components/ui/section";
import { catalog, tryGet } from "@/lib/api";
import { isUsableImage, storeLogo } from "@/lib/utils/product";
import { formatNumber } from "@/lib/utils";

export const revalidate = 180;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await tryGet(() => catalog.storeProfile(slug), "store-meta");
  if (!profile?.store) return { title: "Store" };
  return {
    title: profile.store.store_name,
    description: `Shop ${profile.store.store_name} on Alaba Marketplace. Verified seller with nationwide delivery across Nigeria.`,
  };
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await tryGet(() => catalog.storeProfile(slug), "store");
  if (!profile?.store) notFound();

  const { store, category, banners } = profile;
  const products = await tryGet(
    () => catalog.storeProducts(store.id, { take: 36 }),
    "store-products",
  );

  return (
    <div className="container-page space-y-4 py-4">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Stores", href: "/stores" },
          { label: store.store_name },
        ]}
      />

      {/* Store header */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="relative h-28 bg-gradient-to-r from-brand-500 to-plum-700 sm:h-40">
          {isUsableImage(store.cover_image) && (
            <Image src={store.cover_image as string} alt="" fill sizes="100vw" className="object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <span className="relative -mt-12 size-20 shrink-0 overflow-hidden rounded-xl border-4 border-surface bg-white sm:-mt-16 sm:size-24">
            <Image
              src={storeLogo(store.logo_upload)}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
            />
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold text-fg sm:text-xl">{store.store_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-muted">
              {store.averageRating > 0 ? (
                <Rating value={store.averageRating} count={store.ratings} showValue />
              ) : (
                <span className="inline-flex items-center gap-1 text-xs">
                  <Star className="size-3.5" /> New seller
                </span>
              )}
              {store.business_address && (
                <span className="inline-flex items-center gap-1 text-xs">
                  <MapPin className="size-3.5" /> {store.business_address}
                </span>
              )}
              {products && (
                <span className="inline-flex items-center gap-1 text-xs">
                  <Package className="size-3.5" /> {formatNumber(products.totalItems)} products
                </span>
              )}
            </div>
            {store.business_types && store.business_types.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {store.business_types.map((t) => (
                  <li key={t}>
                    <Badge variant="soft">{t}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {banners.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {banners.slice(0, 2).map((b) => (
            <li key={b.id} className="relative aspect-[3/1] overflow-hidden rounded-lg">
              <Image
                src={b.img_desk || b.img_mob}
                alt={b.title ?? ""}
                fill
                sizes="(max-width: 640px) 100vw, 50vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      )}

      {category.length > 0 && (
        <Section title="Shop by department" bodyClassName="p-3">
          <ul className="scrollbar-none flex gap-2 overflow-x-auto">
            {category.map((c) => (
              <li key={c._id} className="shrink-0">
                <Link
                  href={`/category/${c.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-fg-secondary hover:border-brand-500 hover:text-brand-600"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={`All products from ${store.store_name}`}>
        <ProductGrid
          products={products?.items ?? []}
          columns="wide"
          emptyTitle="No products listed yet"
          emptyDescription="This seller has not published any products. Check back soon."
        />
      </Section>
    </div>
  );
}
