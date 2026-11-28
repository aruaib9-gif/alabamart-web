import type { MetadataRoute } from "next";
import { catalogSafe } from "@/lib/api";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/categories",
    "/deals",
    "/stores",
    "/sell",
    "/help",
    "/contact",
    "/about",
    "/terms",
    "/privacy",
    "/track-order",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  // Both levels of the tree are browsable at /category/<slug>.
  const tree = await catalogSafe.categoryTree();
  const categoryRoutes: MetadataRoute.Sitemap = tree.flatMap((category) => [
    {
      url: `${siteUrl}/category/${category.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...category.sub_categories.map((sub) => ({
      url: `${siteUrl}/category/${sub.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ]);

  return [...staticRoutes, ...categoryRoutes];
}
