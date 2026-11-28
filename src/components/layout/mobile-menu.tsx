"use client";

import Link from "next/link";
import {
  ChevronRight,
  Heart,
  HelpCircle,
  LogOut,
  Package,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import type { Category } from "@/types/domain";

export function MobileMenu({
  open,
  onOpenChange,
  categories,
  isAuthenticated,
  isSeller,
  isAdmin,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  isAuthenticated: boolean;
  isSeller: boolean;
  isAdmin: boolean;
  onSignOut: () => void | Promise<void>;
}) {
  const row =
    "flex items-center justify-between gap-3 px-4 py-3 text-sm text-fg hover:bg-surface-sunken";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" title="Menu">
        <div className="border-b border-line p-4">
          {isAuthenticated ? (
            <div className="flex gap-2">
              <Button asChild block size="sm" variant="outline">
                <SheetClose asChild>
                  <Link href="/account">My account</Link>
                </SheetClose>
              </Button>
              <Button block size="sm" variant="ghost" onClick={() => void onSignOut()}>
                <LogOut className="size-4" /> Sign out
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button asChild block size="sm">
                <SheetClose asChild>
                  <Link href="/login">Sign in</Link>
                </SheetClose>
              </Button>
              <Button asChild block size="sm" variant="outline">
                <SheetClose asChild>
                  <Link href="/register">Register</Link>
                </SheetClose>
              </Button>
            </div>
          )}
        </div>

        <div className="py-2">
          <p className="px-4 py-2 text-2xs font-semibold uppercase tracking-wide text-fg-muted">
            Shop by category
          </p>
          <ul>
            {categories.map((c) => (
              <li key={c.id}>
                <SheetClose asChild>
                  <Link href={`/category/${c.slug}`} className={row}>
                    <span className="min-w-0">
                      <span className="block truncate">{c.name}</span>
                      {c.sub_categories.length > 0 && (
                        <span className="block text-xs text-fg-muted">
                          {c.sub_categories.length} sub-categories
                        </span>
                      )}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-fg-muted" />
                  </Link>
                </SheetClose>
              </li>
            ))}
            <li>
              <SheetClose asChild>
                <Link href="/categories" className={`${row} font-semibold text-brand-600`}>
                  All categories
                  <ChevronRight className="size-4" />
                </Link>
              </SheetClose>
            </li>
          </ul>
        </div>

        <div className="border-t border-line py-2">
          <ul>
            {isAuthenticated && (
              <>
                <li>
                  <SheetClose asChild>
                    <Link href="/account/orders" className={row}>
                      <span className="flex items-center gap-3">
                        <Package className="size-4 text-fg-muted" /> My orders
                      </span>
                    </Link>
                  </SheetClose>
                </li>
                <li>
                  <SheetClose asChild>
                    <Link href="/account/wishlist" className={row}>
                      <span className="flex items-center gap-3">
                        <Heart className="size-4 text-fg-muted" /> Saved items
                      </span>
                    </Link>
                  </SheetClose>
                </li>
              </>
            )}
            {isSeller && (
              <li>
                <SheetClose asChild>
                  <Link href="/seller" className={row}>
                    <span className="flex items-center gap-3">
                      <Store className="size-4 text-fg-muted" /> Seller centre
                    </span>
                  </Link>
                </SheetClose>
              </li>
            )}
            {isAdmin && (
              <li>
                <SheetClose asChild>
                  <Link href="/admin" className={row}>
                    <span className="flex items-center gap-3">
                      <ShieldCheck className="size-4 text-fg-muted" /> Admin console
                    </span>
                  </Link>
                </SheetClose>
              </li>
            )}
            <li>
              <SheetClose asChild>
                <Link href="/sell" className={row}>
                  <span className="flex items-center gap-3">
                    <Store className="size-4 text-fg-muted" /> Sell on Alaba Marketplace
                  </span>
                </Link>
              </SheetClose>
            </li>
            <li>
              <SheetClose asChild>
                <Link href="/track-order" className={row}>
                  <span className="flex items-center gap-3">
                    <Package className="size-4 text-fg-muted" /> Track my order
                  </span>
                </Link>
              </SheetClose>
            </li>
            <li>
              <SheetClose asChild>
                <Link href="/help" className={row}>
                  <span className="flex items-center gap-3">
                    <HelpCircle className="size-4 text-fg-muted" /> Help centre
                  </span>
                </Link>
              </SheetClose>
            </li>
            {!isAuthenticated && (
              <li>
                <SheetClose asChild>
                  <Link href="/login" className={row}>
                    <span className="flex items-center gap-3">
                      <User className="size-4 text-fg-muted" /> Sign in
                    </span>
                  </Link>
                </SheetClose>
              </li>
            )}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
}
