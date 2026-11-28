"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut, MapPin, Package, Settings, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

const links = [
  { href: "/account", label: "Overview", icon: User, exact: true },
  { href: "/account/orders", label: "My orders", icon: Package },
  { href: "/account/wishlist", label: "Saved items", icon: Heart },
  { href: "/account/addresses", label: "Address book", icon: MapPin },
  { href: "/account/settings", label: "Account settings", icon: Settings },
];

export function AccountNav() {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <nav aria-label="Account" className="rounded-lg border border-line bg-surface p-2">
      <ul className="space-y-0.5">
        {links.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-brand-50 font-semibold text-brand-700"
                    : "text-fg-secondary hover:bg-surface-sunken hover:text-fg",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="pt-1">
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-(--color-danger) hover:bg-(--color-danger-soft)"
          >
            <LogOut className="size-4 shrink-0" />
            Sign out
          </button>
        </li>
      </ul>
    </nav>
  );
}
