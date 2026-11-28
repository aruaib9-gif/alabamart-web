"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { LocalCartItem, ProductSummary } from "@/types/domain";
import { pricing, productImage } from "@/lib/utils/product";

/**
 * The cart lives in the browser for everyone, signed in or not.
 *
 * Keeping one source of truth means the cart never empties on sign-out and
 * never blocks on a round trip. `syncToServer` pushes it up once a buyer
 * signs in, so checkout and the seller side see the same lines.
 */

interface CartState {
  items: LocalCartItem[];
  /** Set after a successful push to the server cart. */
  lastSyncedAt: number | null;

  add: (product: ProductSummary, quantity?: number, variantId?: string | number | null) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  markSynced: () => void;
}

function lineKey(productId: string | number, variantId: string | number | null): string {
  return `${productId}::${variantId ?? "default"}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      lastSyncedAt: null,

      add: (product, quantity = 1, variantId = null) =>
        set((state) => {
          const productId = product._id ?? product.id ?? product.pid;
          const key = lineKey(productId, variantId);
          const { price, wasPrice } = pricing(product);
          const max = Math.max(1, Number(product.unit) || 1);
          const existing = state.items.find((i) => i.key === key);

          if (existing) {
            return {
              items: state.items.map((i) =>
                i.key === key
                  ? { ...i, quantity: Math.min(max, i.quantity + quantity) }
                  : i,
              ),
            };
          }

          const line: LocalCartItem = {
            key,
            pid: product.pid,
            productId,
            variantId,
            slug: product.slug,
            title: product.title || product.name,
            image: productImage(product),
            price,
            retail_rate: wasPrice ?? price,
            quantity: Math.min(max, Math.max(1, quantity)),
            maxQuantity: max,
            storeId: product.store_id,
            storeName: product.storeDetails?.store_name ?? "Alaba Marketplace seller",
          };
          return { items: [...state.items, line] };
        }),

      setQuantity: (key, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.key !== key)
              : state.items.map((i) =>
                  i.key === key
                    ? { ...i, quantity: Math.min(i.maxQuantity, quantity) }
                    : i,
                ),
        })),

      remove: (key) => set((state) => ({ items: state.items.filter((i) => i.key !== key) })),

      clear: () => set({ items: [], lastSyncedAt: null }),

      markSynced: () => set({ lastSyncedAt: Date.now() }),
    }),
    {
      name: "alabamart.cart",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

// ── Derived values ──────────────────────────────────────────────────────────

export function cartCount(items: LocalCartItem[]): number {
  return items.reduce((n, i) => n + i.quantity, 0);
}

export function cartSubtotal(items: LocalCartItem[]): number {
  return items.reduce((n, i) => n + i.price * i.quantity, 0);
}

export function cartSavings(items: LocalCartItem[]): number {
  return items.reduce((n, i) => n + Math.max(0, i.retail_rate - i.price) * i.quantity, 0);
}

/** Checkout groups lines by seller, because each store ships separately. */
export function groupByStore(items: LocalCartItem[]) {
  const groups = new Map<string, { storeId: string | number; storeName: string; items: LocalCartItem[] }>();
  for (const item of items) {
    const id = String(item.storeId);
    const group = groups.get(id);
    if (group) group.items.push(item);
    else groups.set(id, { storeId: item.storeId, storeName: item.storeName, items: [item] });
  }
  return [...groups.values()];
}
