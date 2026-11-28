"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductTile } from "./product-card";
import type { ProductSummary } from "@/types/domain";
import { inStockOnly } from "@/lib/utils/product";

/** A horizontally scrolling product strip with desktop arrow controls. */
export function ProductRail({ products: all }: { products: ProductSummary[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const products = inStockOnly(all);

  function scrollBy(direction: -1 | 1) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  }

  if (products.length === 0) return null;

  return (
    <div className="relative">
      <div ref={ref} className="scrollbar-none flex gap-3 overflow-x-auto scroll-smooth">
        {products.map((p, i) => (
          <ProductTile key={`${p.pid}-${i}`} product={p} />
        ))}
      </div>

      {products.length > 5 && (
        <>
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Scroll left"
            className="absolute -left-3 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-(--shadow-raised) hover:bg-surface-sunken lg:grid"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Scroll right"
            className="absolute -right-3 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface shadow-(--shadow-raised) hover:bg-surface-sunken lg:grid"
          >
            <ChevronRight className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}
