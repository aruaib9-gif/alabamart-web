import type { MetadataRoute } from "next";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Alaba Marketplace";

/**
 * Served at /manifest.webmanifest, and linked automatically by Next.
 *
 * `background_color` is the splash screen behind the icon while the app
 * starts, so it stays white in both themes; `theme_color` is the brand
 * orange the OS paints around the window.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteName} — Shop electronics, phones & more in Nigeria`,
    short_name: siteName,
    description:
      "Shop phones, laptops, electronics, fashion and home goods from thousands of verified sellers at Alaba International Market.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ff5f15",
    categories: ["shopping", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        // Launchers crop to their own shape. The mark sits in the middle
        // half of the artwork, so a mask only ever takes gradient off the
        // edges — the same file serves as the maskable one.
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
