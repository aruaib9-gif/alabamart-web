"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";

export function SearchBar({
  className,
  defaultValue = "",
  autoFocus,
  onSubmitted,
}: {
  className?: string;
  defaultValue?: string;
  autoFocus?: boolean;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [value, setValue] = React.useState(defaultValue);
  const [focused, setFocused] = React.useState(false);
  const recentSearches = useUiStore((s) => s.recentSearches);
  const recordSearch = useUiStore((s) => s.recordSearch);
  const clearSearches = useUiStore((s) => s.clearSearches);

  function go(term: string) {
    const q = term.trim();
    if (!q) return;
    recordSearch(q);
    setFocused(false);
    onSubmitted?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className={cn("relative w-full", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
        }}
        className="flex w-full items-stretch overflow-hidden rounded-md border-2 border-brand-500 bg-white"
      >
        <input
          type="search"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          // Blur fires before a suggestion's click lands; defer so the click wins.
          onBlur={() => window.setTimeout(() => setFocused(false), 150)}
          placeholder="Search phones, laptops, generators…"
          aria-label="Search products"
          className="h-10 min-w-0 flex-1 bg-white px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue("")}
            className="px-2 text-ink-400 hover:text-ink-700"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"
        >
          <Search className="size-4" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      {focused && recentSearches.length > 0 && (
        <div className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-(--shadow-overlay)">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-2xs font-semibold uppercase tracking-wide text-fg-muted">
              Recent searches
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={clearSearches}
              className="text-xs text-brand-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <ul className="pb-1">
            {recentSearches.map((term) => (
              <li key={term}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(term)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-fg hover:bg-surface-sunken"
                >
                  <Search className="size-3.5 text-fg-muted" />
                  {term}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
