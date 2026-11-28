"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Rating } from "@/components/ui/rating";
import { cn } from "@/lib/utils";
import type { SubCategory } from "@/types/domain";

export interface Filters {
  minPrice: string;
  maxPrice: string;
  rating: number | null;
  inStockOnly: boolean;
  /** A sub-category id, applied server-side via the `subCategory` param. */
  subCategory: string | null;
}

export const emptyFilters: Filters = {
  minPrice: "",
  maxPrice: "",
  rating: null,
  inStockOnly: false,
  subCategory: null,
};

const PRICE_BANDS: Array<[string, number, number | null]> = [
  ["Under ₦10,000", 0, 10_000],
  ["₦10,000 – ₦50,000", 10_000, 50_000],
  ["₦50,000 – ₦200,000", 50_000, 200_000],
  ["₦200,000 – ₦500,000", 200_000, 500_000],
  ["Over ₦500,000", 500_000, null],
];

export function FilterPanel({
  value,
  onChange,
  subCategories = [],
  className,
}: {
  value: Filters;
  onChange: (next: Filters) => void;
  subCategories?: SubCategory[];
  className?: string;
}) {
  const set = <K extends keyof Filters>(key: K, v: Filters[K]) =>
    onChange({ ...value, [key]: v });

  const dirty =
    value.minPrice !== "" ||
    value.maxPrice !== "" ||
    value.rating !== null ||
    value.inStockOnly ||
    value.subCategory !== null;

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-fg">Filters</h2>
        {dirty && (
          <button
            type="button"
            onClick={() => onChange(emptyFilters)}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
          >
            <X className="size-3" /> Clear all
          </button>
        )}
      </div>

      {subCategories.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
            Sub-category
          </legend>
          <ul className="max-h-56 space-y-1 overflow-y-auto scrollbar-thin pr-1">
            {subCategories.map((sub) => (
              <li key={sub._id}>
                <button
                  type="button"
                  onClick={() =>
                    set("subCategory", value.subCategory === sub._id ? null : sub._id)
                  }
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-sunken",
                    value.subCategory === sub._id
                      ? "bg-brand-50 font-semibold text-brand-700"
                      : "text-fg-secondary",
                  )}
                >
                  {sub.name}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Price
        </legend>
        <ul className="space-y-1">
          {PRICE_BANDS.map(([label, min, max]) => {
            const active =
              value.minPrice === String(min) && value.maxPrice === (max === null ? "" : String(max));
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() =>
                    active
                      ? onChange({ ...value, minPrice: "", maxPrice: "" })
                      : onChange({
                          ...value,
                          minPrice: String(min),
                          maxPrice: max === null ? "" : String(max),
                        })
                  }
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-sunken",
                    active ? "bg-brand-50 font-semibold text-brand-700" : "text-fg-secondary",
                  )}
                >
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1">
            <Label htmlFor="min-price" className="text-2xs">
              Min
            </Label>
            <Input
              id="min-price"
              type="number"
              inputMode="numeric"
              placeholder="0"
              value={value.minPrice}
              onChange={(e) => set("minPrice", e.target.value)}
              className="h-9"
            />
          </div>
          <span className="mt-5 text-fg-muted">–</span>
          <div className="flex-1">
            <Label htmlFor="max-price" className="text-2xs">
              Max
            </Label>
            <Input
              id="max-price"
              type="number"
              inputMode="numeric"
              placeholder="Any"
              value={value.maxPrice}
              onChange={(e) => set("maxPrice", e.target.value)}
              className="h-9"
            />
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Rating
        </legend>
        <ul className="space-y-1">
          {[4, 3, 2].map((r) => (
            <li key={r}>
              <button
                type="button"
                onClick={() => set("rating", value.rating === r ? null : r)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-sunken",
                  value.rating === r ? "bg-brand-50 text-brand-700" : "text-fg-secondary",
                )}
              >
                <Rating value={r} size="xs" />
                <span>& up</span>
              </button>
            </li>
          ))}
        </ul>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-fg-secondary">
        <input
          type="checkbox"
          checked={value.inStockOnly}
          onChange={(e) => set("inStockOnly", e.target.checked)}
          className="size-4 rounded border-line-strong accent-(--color-brand-500)"
        />
        In stock only
      </label>
    </div>
  );
}

/** Applies the filters the API cannot express, on the page the API returned. */
export function applyClientFilters<
  T extends { price: number; averageRating: number; unit: number; status: boolean },
>(products: T[], filters: Filters): T[] {
  return products.filter((p) => {
    if (filters.inStockOnly && (p.unit <= 0 || p.status === false)) return false;
    if (filters.rating !== null && p.averageRating < filters.rating) return false;
    const min = filters.minPrice === "" ? null : Number(filters.minPrice);
    const max = filters.maxPrice === "" ? null : Number(filters.maxPrice);
    if (min !== null && !Number.isNaN(min) && p.price < min) return false;
    if (max !== null && !Number.isNaN(max) && p.price > max) return false;
    return true;
  });
}

export function FilterChips({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
}) {
  const chips: Array<{ label: string; clear: () => void }> = [];

  if (filters.minPrice || filters.maxPrice) {
    chips.push({
      label: `₦${filters.minPrice || "0"} – ${filters.maxPrice ? `₦${filters.maxPrice}` : "any"}`,
      clear: () => onChange({ ...filters, minPrice: "", maxPrice: "" }),
    });
  }
  if (filters.rating !== null) {
    chips.push({
      label: `${filters.rating}★ & up`,
      clear: () => onChange({ ...filters, rating: null }),
    });
  }
  if (filters.inStockOnly) {
    chips.push({
      label: "In stock",
      clear: () => onChange({ ...filters, inStockOnly: false }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.label}>
          <button
            type="button"
            onClick={chip.clear}
            className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface px-3 py-1 text-xs text-fg-secondary hover:border-brand-500 hover:text-brand-600"
          >
            {chip.label}
            <X className="size-3" />
          </button>
        </li>
      ))}
      <li>
        <Button variant="link" size="sm" onClick={() => onChange(emptyFilters)}>
          Clear all
        </Button>
      </li>
    </ul>
  );
}
