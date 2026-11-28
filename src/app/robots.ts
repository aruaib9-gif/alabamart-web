import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Nothing behind a sign-in, and nothing transactional, belongs in an index.
      disallow: ["/account", "/admin", "/seller", "/cart", "/checkout", "/search"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
