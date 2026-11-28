import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { catalogSafe } from "@/lib/api";

/**
 * The storefront shell. The category tree is fetched once here and shared
 * with the header, so every page reuses one request.
 */
export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categories = await catalogSafe.categoryTree();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header categories={categories} />
      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
      <Footer />
      <MobileTabBar />
    </div>
  );
}
