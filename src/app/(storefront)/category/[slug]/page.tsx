import { Suspense } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ResultsView } from "@/components/search/results-view";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { catalogSafe } from "@/lib/api";
import { resolveCategorySlug } from "@/lib/api/catalog";
import { isUsableImage } from "@/lib/utils/product";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = resolveCategorySlug(await catalogSafe.categoryTree(), slug);
  if (!resolved) return { title: "Category not found" };

  const node = resolved.kind === "category" ? resolved.category : resolved.subCategory;
  return {
    title: node.name,
    description:
      node.description?.replace(/^"|"$/g, "") ??
      `Shop ${node.name} from verified sellers on Alaba Marketplace. Nationwide delivery.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [tree, settings] = await Promise.all([
    catalogSafe.categoryTree(),
    catalogSafe.settings(),
  ]);

  const resolved = resolveCategorySlug(tree, slug);
  if (!resolved) notFound();

  const isDepartment = resolved.kind === "category";
  const node = isDepartment ? resolved.category : resolved.subCategory;
  const parent = isDepartment ? null : resolved.parent;

  // A department filters by `category`; a sub-category by `subCategory`.
  const filter = isDepartment
    ? { categoryId: resolved.category.id }
    : { subCategoryId: resolved.subCategory._id };

  const siblings = isDepartment
    ? resolved.category.sub_categories
    : (parent?.sub_categories ?? []);

  // Some sub-categories store a label here instead of a URL.
  const bannerSrc = isDepartment ? null : resolved.subCategory.bannerImg;
  const banner = isUsableImage(bannerSrc) ? bannerSrc : null;
  const description = node.description?.replace(/^"|"$/g, "");

  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories" },
    ...(parent ? [{ label: parent.name, href: `/category/${parent.slug}` }] : []),
    { label: node.name },
  ];

  return (
    <div className="container-page py-4">
      <Breadcrumbs className="mb-4" items={crumbs} />

      {banner && (
        <div className="relative mb-5 aspect-[1200/240] overflow-hidden rounded-lg">
          <Image src={banner} alt={node.name} fill priority sizes="100vw" className="object-cover" />
        </div>
      )}

      {description && <p className="mb-4 max-w-3xl text-sm text-fg-muted">{description}</p>}

      {siblings.length > 0 && (
        <nav
          className="mb-5"
          aria-label={isDepartment ? "Sub-categories" : `More in ${parent?.name ?? "this department"}`}
        >
          <ul className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
            {siblings.map((sub) => {
              const active = !isDepartment && sub._id === resolved.subCategory._id;
              return (
                <li key={sub._id} className="shrink-0">
                  <Link
                    href={`/category/${sub.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "inline-flex items-center rounded-full border border-brand-500 bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700"
                        : "inline-flex items-center rounded-full border border-line px-3 py-1.5 text-sm text-fg-secondary hover:border-brand-500 hover:text-brand-600"
                    }
                  >
                    {sub.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <Suspense fallback={<ProductGridSkeleton />}>
        <ResultsView
          heading={node.name}
          categoryId={filter.categoryId}
          subCategoryId={filter.subCategoryId}
          subCategories={siblings}
          mode={settings?.type === "multi" ? "multi" : "single"}
        />
      </Suspense>
    </div>
  );
}
