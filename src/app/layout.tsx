import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";
import { themeInitScript } from "@/components/layout/theme-toggle";

/**
 * Plus Jakarta Sans: friendly, highly legible, and one of the few Google
 * fonts with its own naira sign. ₦ (U+20A6) ships in the latin-ext subset,
 * so that subset is required — without it prices fall back to another font.
 */
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Alaba Marketplace";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — Shop electronics, phones & more in Nigeria`,
    template: `%s | ${siteName}`,
  },
  description:
    "Shop phones, laptops, electronics, fashion and home goods from thousands of verified sellers at Alaba International Market. Secure payment, nationwide shipping.",
  openGraph: {
    type: "website",
    siteName,
    url: siteUrl,
    title: `${siteName} — Nigeria's electronics marketplace`,
    description:
      "Thousands of verified sellers. Phones, laptops, electronics, fashion and home goods delivered nationwide.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141920" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={jakarta.variable} suppressHydrationWarning>
      <head>
        {/* Applies a saved light/dark choice before paint. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
