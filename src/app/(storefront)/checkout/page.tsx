import type { Metadata } from "next";
import { CheckoutView } from "@/components/cart/checkout-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-page py-4">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <h1 className="mb-5 text-xl font-bold text-fg">Checkout</h1>
      <CheckoutView />
    </div>
  );
}
