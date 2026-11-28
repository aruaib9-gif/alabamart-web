import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { EmptyState } from "@/components/ui/empty-state";
import { catalogSafe } from "@/lib/api";
import { imageSrc } from "@/lib/utils/product";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "All categories",
  description:
    "Browse every department on Alaba Marketplace — phones, televisions, generators, solar, kitchen, fashion and more.",
};

export default async function CategoriesPage() {
  const categories = await catalogSafe.categoryTree();

  return (
    <div className="container-page py-4">
      <Breadcrumbs className="mb-4" items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
      <h1 className="text-xl font-bold text-fg">Shop by category</h1>
      <p className="mb-5 mt-1 text-sm text-fg-muted">
        {categories.length} departments across the marketplace.
      </p>

      {categories.length === 0 ? (
        <EmptyState
          title="Categories unavailable"
          description="We could not load the category list just now. Please try again shortly."
        />
      ) : (
        <ul className="space-y-4">
          {categories.map((category) => (
            <li key={category.id}>
              <section className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex items-center gap-4 border-b border-line p-4">
                  <Link
                    href={`/category/${category.slug}`}
                    className="relative size-16 shrink-0 overflow-hidden rounded-md border border-line bg-white"
                  >
                    <Image
                      src={imageSrc(category.image)}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/category/${category.slug}`}
                      className="text-base font-bold text-fg hover:text-brand-600"
                    >
                      {category.name}
                    </Link>
                    {category.description && (
                      <p className="line-clamp-1 text-sm text-fg-muted">
                        {category.description.replace(/^"|"$/g, "")}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/category/${category.slug}`}
                    className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-brand-600 hover:underline"
                  >
                    <span className="hidden sm:inline">Shop all</span>
                    <ChevronRight className="size-4" />
                  </Link>
                </div>

                {category.sub_categories.length > 0 && (
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-1 p-4 sm:grid-cols-3 lg:grid-cols-4">
                    {category.sub_categories.map((sub) => (
                      <li key={sub._id}>
                        <Link
                          href={`/category/${sub.slug}`}
                          className="block truncate py-1 text-sm text-fg-secondary hover:text-brand-600 hover:underline"
                        >
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
