import type { ProductSummary } from "@/types/domain";
import { discountPercent } from "./format";

const PLACEHOLDER = "/images/product-placeholder.svg";

/**
 * `next/image` throws on a src that is neither absolute nor root-relative,
 * and the upstream data is not clean: one sub-category ships
 * `bannerImg: "Laptop"`, a label where a URL belongs. Anything that is not
 * usable as a src falls back rather than taking the page down.
 */
export function imageSrc(
  src: string | null | undefined,
  fallback: string = PLACEHOLDER,
): string {
  const value = src?.trim();
  if (!value) return fallback;
  return /^(https?:\/\/|\/)/i.test(value) ? value : fallback;
}

/** True when a value can be handed to `next/image` or a metadata URL. */
export function isUsableImage(src: string | null | undefined): boolean {
  const value = src?.trim();
  return Boolean(value) && /^(https?:\/\/|\/)/i.test(value as string);
}

/** The API sends `null` images, S3 URLs and occasional empty strings. */
export function productImage(product: Pick<ProductSummary, "image">): string {
  return imageSrc(product.image);
}

export function storeLogo(logo: string | null | undefined): string {
  return imageSrc(logo, "/images/store-placeholder.svg");
}

/**
 * `retail_rate` is the list price and `price` the selling price, but most
 * sellers set them equal. Only treat it as a markdown when they differ.
 */
export function pricing(product: Pick<ProductSummary, "price" | "retail_rate">) {
  const price = Number(product.price) || 0;
  const was = Number(product.retail_rate) || 0;
  const pct = discountPercent(price, was);
  return { price, wasPrice: pct ? was : null, discountPercent: pct };
}

export function inStock(product: Pick<ProductSummary, "unit" | "status">): boolean {
  return product.status !== false && Number(product.unit) > 0;
}

/** Storefront listings never show sold-out or hidden products. */
export function inStockOnly<T extends Pick<ProductSummary, "unit" | "status">>(products: T[]): T[] {
  return products.filter(inStock);
}

export function stockLabel(unit: number): { label: string; tone: "low" | "ok" | "out" } {
  const n = Number(unit) || 0;
  if (n <= 0) return { label: "Out of stock", tone: "out" };
  if (n <= 5) return { label: `Only ${n} left`, tone: "low" };
  return { label: "In stock", tone: "ok" };
}

export function productHref(product: Pick<ProductSummary, "pid" | "slug">): string {
  return `/product/${product.slug || "item"}-p-${product.pid}`;
}

/** Pulls the pid back out of a `/product/<slug>-p-<pid>` path segment. */
export function pidFromSlug(segment: string): string {
  const marker = "-p-";
  const idx = segment.lastIndexOf(marker);
  return idx === -1 ? segment : segment.slice(idx + marker.length);
}

export function storeHref(slug: string | null | undefined): string {
  return slug ? `/store/${slug}` : "/stores";
}
