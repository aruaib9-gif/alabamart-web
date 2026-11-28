"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid3x3, Heart, Home, ShoppingCart, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/categories", label: "Categories", icon: Grid3x3 },
  { href: "/cart", label: "Cart", icon: ShoppingCart },
  { href: "/account/wishlist", label: "Saved", icon: Heart },
  { href: "/account", label: "Account", icon: User },
];

/** Temu-style persistent bottom bar. Mobile only. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { count } = useCart();
  const { hydrated } = useAuth();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Primary"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-2 text-2xs font-medium",
                  active ? "text-brand-600" : "text-fg-muted",
                )}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {tab.href === "/cart" && hydrated && count > 0 && (
                    <span className="absolute -right-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                      {count > 9 ? "9+" : count}
                    </span>
                  )}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
