"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { imageSrc } from "@/lib/utils/product";
import type { Category, SubCategory } from "@/types/domain";

const FALLBACK = "/images/product-placeholder.svg";
/** Compact rows fit more per line: thirteen plus the "all of" card. */
const MAX_TILES = 13;

/**
 * The market has thirteen "Lines", each with its own sub-categories. A flat
 * grid of circles always breaks into a ragged second row and hides the depth
 * underneath, so this pairs a plain line picker with the selected line's
 * sub-categories as compact rows — a thumbnail beside the name, so a dozen
 * of them cost less height than four picture tiles did.
 *
 * Hover previews on a pointer device and click/keyboard selects, so the panel
 * is never more than one interaction away on any input.
 */
export function CategoryExplorer({ categories }: { categories: Category[] }) {
  const [activeId, setActiveId] = React.useState(categories[0]?.id ?? "");
  const active = categories.find((c) => c.id === activeId) ?? categories[0];

  if (!active) return null;

  const subs = active.sub_categories.slice(0, MAX_TILES);
  const shortName = active.name.replace(/\s*Line$/i, "");

  return (
    <div className="space-y-4">
      {/* Line picker — text only; thumbnails here fight the tiles below. */}
      <ul
        role="tablist"
        aria-label="Product lines"
        className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {categories.map((c) => {
          const selected = c.id === active.id;
          return (
            <li key={c.id} className="shrink-0">
              <button
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(c.id)}
                onMouseEnter={() => setActiveId(c.id)}
                onFocus={() => setActiveId(c.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200",
                  selected
                    ? "bg-fg font-semibold text-surface"
                    : "text-fg-secondary hover:bg-surface hover:text-fg",
                )}
              >
                {c.name.replace(/\s*Line$/i, "")}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Selected line. auto-fill keeps the empty tracks, so every row is the
          same size whether a line has three sub-categories or eighteen. */}
      <ul
        key={active.id}
        className="animate-fade-up grid grid-cols-1 gap-2 sm:grid-cols-2 lg:[grid-template-columns:repeat(auto-fill,minmax(13rem,1fr))]"
      >
        {subs.map((sub) => (
          <li key={sub._id}>
            <SubCategoryTile sub={sub} />
          </li>
        ))}
        <li>
          <Link
            href={`/category/${active.slug}`}
            className="group flex h-full items-center gap-2.5 rounded-lg bg-brand-500/8 p-1.5 pr-3 ring-1 ring-brand-500/25 transition-colors duration-200 hover:bg-brand-500/15 hover:ring-brand-500/50"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-500/15 text-brand-600">
              <LayoutGrid className="size-4.5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 block text-xs font-semibold text-fg group-hover:text-brand-600">
                All of {shortName}
              </span>
              <span className="block text-2xs text-fg-muted">
                {active.sub_categories.length > 0
                  ? `${active.sub_categories.length} sub-categories`
                  : "Browse the line"}
              </span>
            </span>
            <ArrowRight className="size-3.5 shrink-0 text-brand-600 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </li>
      </ul>
    </div>
  );
}

function SubCategoryTile({ sub }: { sub: SubCategory }) {
  return (
    <Link
      href={`/category/${sub.slug}`}
      className="group flex h-full items-center gap-2.5 rounded-lg bg-surface p-1.5 pr-3 ring-1 ring-line transition-colors duration-200 hover:bg-brand-500/10 hover:ring-brand-400"
    >
      <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-line">
        <Image
          src={imageSrc(sub.image || sub.bannerImg, FALLBACK)}
          alt=""
          fill
          sizes="40px"
          className="object-cover"
        />
      </span>
      <span className="line-clamp-2 min-w-0 flex-1 text-xs font-semibold text-fg group-hover:text-brand-600">
        {sub.name}
      </span>
    </Link>
  );
}
