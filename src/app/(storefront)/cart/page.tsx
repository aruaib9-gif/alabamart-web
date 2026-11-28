import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = {
  title: "Shopping cart",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="container-page py-4">
      <Breadcrumbs className="mb-4" items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <h1 className="mb-5 text-xl font-bold text-fg">Shopping cart</h1>
      <CartView />
    </div>
  );
}
