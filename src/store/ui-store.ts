"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface RecentProduct {
  pid: string;
  slug: string;
  title: string;
  image: string;
  price: number;
  viewedAt: number;
}

interface UiState {
  /** Most-recent-first, capped so localStorage stays small. */
  recentlyViewed: RecentProduct[];
  recentSearches: string[];
  wishlist: string[];

  recordView: (p: Omit<RecentProduct, "viewedAt">) => void;
  recordSearch: (term: string) => void;
  clearSearches: () => void;
  toggleWishlist: (pid: string) => void;
}

const MAX_RECENT = 20;
const MAX_SEARCHES = 8;

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      recentlyViewed: [],
      recentSearches: [],
      wishlist: [],

      recordView: (p) =>
        set((state) => ({
          recentlyViewed: [
            { ...p, viewedAt: Date.now() },
            ...state.recentlyViewed.filter((r) => r.pid !== p.pid),
          ].slice(0, MAX_RECENT),
        })),

      recordSearch: (term) =>
        set((state) => {
          const clean = term.trim();
          if (!clean) return state;
          return {
            recentSearches: [
              clean,
              ...state.recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase()),
            ].slice(0, MAX_SEARCHES),
          };
        }),

      clearSearches: () => set({ recentSearches: [] }),

      toggleWishlist: (pid) =>
        set((state) => ({
          wishlist: state.wishlist.includes(pid)
            ? state.wishlist.filter((p) => p !== pid)
            : [pid, ...state.wishlist],
        })),
    }),
    { name: "alabamart.ui", storage: createJSONStorage(() => localStorage) },
  ),
);
