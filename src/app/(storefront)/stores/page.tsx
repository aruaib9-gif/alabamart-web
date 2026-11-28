import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Store } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Rating } from "@/components/ui/rating";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { catalogSafe } from "@/lib/api";
import { storeLogo } from "@/lib/utils/product";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Browse stores",
  description: "Shop from verified sellers across Alaba International Market and all of Nigeria.",
};

export default async function StoresPage() {
  const stores = await catalogSafe.topStores();
  const items = stores?.items ?? [];

  return (
    <div className="container-page py-4">
      <Breadcrumbs className="mb-4" items={[{ label: "Home", href: "/" }, { label: "Stores" }]} />
      <h1 className="mb-1 text-xl font-bold text-fg">Verified stores</h1>
      <p className="mb-5 text-sm text-fg-muted">
        Every store below has been vetted by the Alaba Marketplace team.
      </p>

      {items.length === 0 ? (
        <EmptyState
          icon={Store}
          title="Store directory unavailable"
          description="We could not load the store list just now. Please try again shortly."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((store) => (
            <li key={String(store.id)}>
              <Link
                href={`/store/${store.slug}`}
                className="group flex h-full flex-col items-center gap-2 rounded-lg border border-line bg-surface p-4 text-center transition-shadow hover:shadow-(--shadow-raised)"
              >
                <span className="relative size-16 overflow-hidden rounded-full border border-line">
                  <Image
                    src={storeLogo(store.logo_upload)}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </span>
                <span className="line-clamp-2 text-sm font-semibold text-fg group-hover:text-brand-600">
                  {store.store_name}
                </span>
                {store.averageRating > 0 ? (
                  <Rating value={store.averageRating} count={store.ratings} size="xs" />
                ) : (
                  <span className="text-2xs text-fg-muted">New seller</span>
                )}
                {store.business_types?.[0] && (
                  <Badge variant="soft">{store.business_types[0]}</Badge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
