"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Heart, Share2, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { Price } from "@/components/ui/price";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { inStock, pricing, stockLabel } from "@/lib/utils/product";
import type { ProductDetail, ProductVariant } from "@/types/domain";

export function BuyBox({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const { addToCart } = useCart();
  const wishlist = useUiStore((s) => s.wishlist);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);

  const variants = product.productVariant ?? [];
  const [variant, setVariant] = React.useState<ProductVariant | null>(variants[0] ?? null);
  const [quantity, setQuantity] = React.useState(1);

  const { price, wasPrice, discountPercent } = pricing({
    price: Number(variant?.price ?? product.price),
    retail_rate: Number(variant?.retail_rate ?? product.retail_rate),
  });
  const available = inStock(product);
  const stock = stockLabel(Number(variant?.unit ?? product.unit));
  const saved = wishlist.includes(product.pid);

  function handleAdd(thenCheckout = false) {
    const ok = addToCart(product, quantity, variant?.id ?? null);
    if (ok && thenCheckout) router.push("/checkout");
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.title, url });
        return;
      } catch {
        // User dismissed the share sheet — fall through to copying.
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  }

  return (
    <div className="space-y-5">
      <div>
        <Price value={price} wasPrice={wasPrice} discountPercent={discountPercent} size="xl" />
        <p
          className={cn(
            "mt-2 text-sm font-medium",
            stock.tone === "out" && "text-(--color-danger)",
            stock.tone === "low" && "text-(--color-warning)",
            stock.tone === "ok" && "text-(--color-success)",
          )}
        >
          {stock.label}
        </p>
      </div>

      {variants.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-fg">
            Variant
            {variant?.name ? <span className="font-normal text-fg-muted"> — {variant.name}</span> : null}
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v, i) => {
              const selected = (variant?.id ?? variants[0]?.id) === v.id;
              return (
                <button
                  key={String(v.id ?? i)}
                  type="button"
                  onClick={() => setVariant(v)}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm transition-colors",
                    selected
                      ? "border-brand-500 bg-brand-50 font-semibold text-brand-700"
                      : "border-line-strong text-fg-secondary hover:border-brand-300",
                  )}
                >
                  {v.value ?? v.name ?? `Option ${i + 1}`}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-fg">Quantity</span>
        <QuantityStepper
          value={quantity}
          min={1}
          max={Math.max(1, Number(variant?.unit ?? product.unit) || 1)}
          onChange={setQuantity}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          block
          disabled={!available}
          onClick={() => handleAdd(false)}
          className="sm:flex-1"
        >
          <ShoppingCart className="size-5" />
          Add to cart
        </Button>
        <Button
          size="lg"
          block
          variant="secondary"
          disabled={!available}
          onClick={() => handleAdd(true)}
          className="sm:flex-1"
        >
          Buy now
        </Button>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="md"
          block
          onClick={() => toggleWishlist(product.pid)}
          aria-pressed={saved}
        >
          <Heart className={cn("size-4", saved && "fill-(--color-deal) text-(--color-deal)")} />
          {saved ? "Saved" : "Save for later"}
        </Button>
        <Button variant="outline" size="md" block onClick={() => void share()}>
          <Share2 className="size-4" /> Share
        </Button>
      </div>

      <ul className="space-y-3 rounded-lg border border-line bg-surface-sunken p-4">
        <li className="flex items-start gap-3 text-sm">
          <Truck className="mt-0.5 size-4 shrink-0 text-brand-600" />
          <span>
            <strong className="text-fg">Delivery</strong>
            <span className="block text-fg-muted">
              Lagos 1–3 working days · nationwide 3–7 working days. Charges calculated at
              checkout.
            </span>
          </span>
        </li>
        <li className="flex items-start gap-3 text-sm">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
          <span>
            <strong className="text-fg">Buyer protection</strong>
            <span className="block text-fg-muted">
              7-day returns on eligible items. Refund if the item is not as described.
            </span>
          </span>
        </li>
      </ul>

      {product.bulk_order && (
        <Badge variant="soft" size="md">
          Bulk orders welcome
        </Badge>
      )}
    </div>
  );
}
