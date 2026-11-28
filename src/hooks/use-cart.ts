"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import {
  cartCount,
  cartSavings,
  cartSubtotal,
  groupByStore,
  useCartStore,
} from "@/store/cart-store";
import type { ProductSummary } from "@/types/domain";
import { inStock } from "@/lib/utils/product";

export function useCart() {
  const items = useCartStore((s) => s.items);
  const add = useCartStore((s) => s.add);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);

  const totals = useMemo(() => {
    const subtotal = cartSubtotal(items);
    return {
      count: cartCount(items),
      subtotal,
      savings: cartSavings(items),
      groups: groupByStore(items),
    };
  }, [items]);

  function addToCart(
    product: ProductSummary,
    quantity = 1,
    variantId: string | number | null = null,
  ) {
    if (!inStock(product)) {
      toast.error("This item is out of stock");
      return false;
    }
    add(product, quantity, variantId);
    toast.success("Added to cart", { description: product.title || product.name });
    return true;
  }

  return { items, ...totals, addToCart, setQuantity, remove, clear };
}
