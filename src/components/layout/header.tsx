"use client";

import * as React from "react";
import Link from "next/link";
import {
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";
import { Logo } from "./logo";
import { SearchBar } from "./search-bar";
import { CategoryNav } from "./category-nav";
import { MobileMenu } from "./mobile-menu";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import type { Category } from "@/types/domain";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function Header({ categories }: { categories: Category[] }) {
  const { user, isAuthenticated, isAdmin, isSeller, hydrated, logout } = useAuth();
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = React.useState(false);

  // Cart count and account state come from localStorage, so render the
  // signed-out shell until the store has hydrated to avoid a markup mismatch.
  const showCount = hydrated && count > 0;

  return (
    <header className="sticky top-0 z-40 bg-surface shadow-(--shadow-card)">
      {/* Utility strip */}
      <div className="hidden bg-ink-900 text-white lg:block">
        <div className="container-page flex h-9 items-center justify-end text-xs">
          <nav className="flex items-center gap-5">
            <Link href="/sell" className="hover:text-brand-300">
              Sell on Alaba Marketplace
            </Link>
            <Link href="/track-order" className="hover:text-brand-300">
              Track my order
            </Link>
            <Link href="/help" className="hover:text-brand-300">
              Help
            </Link>
          </nav>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-page flex h-16 items-center gap-3 lg:gap-6">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="-ml-1 grid size-9 place-items-center rounded-md text-fg lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>

        <Logo showTagline />

        <div className="hidden flex-1 md:block">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-1 lg:gap-2">
          <Dropdown>
            <DropdownTrigger asChild>
              <button className="hidden items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-fg hover:bg-surface-sunken lg:inline-flex">
                <User className="size-5" />
                <span className="max-w-28 truncate">
                  {hydrated && user ? (user.first_name ?? user.name ?? "Account") : "Account"}
                </span>
              </button>
            </DropdownTrigger>
            <DropdownContent className="w-56">
              {hydrated && isAuthenticated ? (
                <>
                  <DropdownLabel>{user?.email}</DropdownLabel>
                  <DropdownSeparator />
                  <DropdownItem asChild>
                    <Link href="/account">
                      <User className="size-4" /> My account
                    </Link>
                  </DropdownItem>
                  <DropdownItem asChild>
                    <Link href="/account/orders">
                      <Package className="size-4" /> My orders
                    </Link>
                  </DropdownItem>
                  <DropdownItem asChild>
                    <Link href="/account/wishlist">
                      <Heart className="size-4" /> Saved items
                    </Link>
                  </DropdownItem>
                  {isSeller && (
                    <>
                      <DropdownSeparator />
                      <DropdownItem asChild>
                        <Link href="/seller">
                          <Store className="size-4" /> Seller centre
                        </Link>
                      </DropdownItem>
                    </>
                  )}
                  {isAdmin && (
                    <>
                      <DropdownSeparator />
                      <DropdownItem asChild>
                        <Link href="/admin">
                          <ShieldCheck className="size-4" /> Admin console
                        </Link>
                      </DropdownItem>
                    </>
                  )}
                  <DropdownSeparator />
                  <DropdownItem onSelect={() => void logout()}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownItem>
                </>
              ) : (
                <div className="p-2">
                  <Button asChild block size="sm">
                    <Link href="/login">Sign in</Link>
                  </Button>
                  <p className="mt-2 text-center text-xs text-fg-muted">
                    New here?{" "}
                    <Link href="/register" className="font-medium text-brand-600 hover:underline">
                      Create an account
                    </Link>
                  </p>
                  <DropdownSeparator />
                  <DropdownItem asChild>
                    <Link href="/track-order">
                      <Package className="size-4" /> Track an order
                    </Link>
                  </DropdownItem>
                  <DropdownItem asChild>
                    <Link href="/help">
                      <HelpCircle className="size-4" /> Help centre
                    </Link>
                  </DropdownItem>
                </div>
              )}
            </DropdownContent>
          </Dropdown>

          {(isSeller || isAdmin) && hydrated && (
            <Link
              href={isAdmin ? "/admin" : "/seller"}
              className="hidden items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-fg hover:bg-surface-sunken xl:inline-flex"
            >
              <LayoutDashboard className="size-5" />
              {isAdmin ? "Admin" : "Seller"}
            </Link>
          )}

          <ThemeToggle />

          <Link
            href="/account/wishlist"
            className="hidden size-10 place-items-center rounded-md text-fg hover:bg-surface-sunken sm:grid"
            aria-label="Saved items"
          >
            <Heart className="size-5" />
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-fg hover:bg-surface-sunken"
          >
            <span className="relative">
              <ShoppingCart className="size-5" />
              {showCount && (
                <span className="absolute -right-2 -top-2 grid min-w-4.5 place-items-center rounded-full bg-brand-500 px-1 text-2xs font-bold text-white">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </span>
            <span className="hidden lg:inline">Cart</span>
          </Link>
        </div>
      </div>

      {/* Mobile search */}
      <div className="container-page pb-3 md:hidden">
        <SearchBar />
      </div>

      <CategoryNav categories={categories} />

      <MobileMenu
        open={menuOpen}
        onOpenChange={setMenuOpen}
        categories={categories}
        isAuthenticated={hydrated && isAuthenticated}
        isSeller={isSeller}
        isAdmin={isAdmin}
        onSignOut={logout}
      />
    </header>
  );
}
