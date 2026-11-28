"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { ExternalLink, LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { cn, initials } from "@/lib/utils";

export interface ConsoleNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface ConsoleNavGroup {
  title?: string;
  items: ConsoleNavItem[];
}

/**
 * The frame shared by the seller centre and the admin console: a fixed
 * sidebar on desktop, a slide-over on mobile, and a sticky top bar.
 */
export function ConsoleShell({
  title,
  groups,
  accent = "brand",
  children,
}: {
  title: string;
  groups: ConsoleNavGroup[];
  accent?: "brand" | "plum";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [open, setOpen] = React.useState(false);

  // Close the slide-over whenever navigation happens.
  React.useEffect(() => setOpen(false), [pathname]);

  const accentBg = accent === "plum" ? "bg-plum-700" : "bg-brand-500";

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
        <Logo size="sm" />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md p-1 text-fg-muted hover:bg-surface-sunken lg:hidden"
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className={cn("px-4 py-3 text-xs font-bold uppercase tracking-wider text-white", accentBg)}>
        {title}
      </div>

      <nav className="flex-1 overflow-y-auto p-3 scrollbar-thin" aria-label={title}>
        {groups.map((group, gi) => (
          <div key={group.title ?? gi} className={gi > 0 ? "mt-5" : undefined}>
            {group.title && (
              <p className="px-3 pb-1.5 text-2xs font-semibold uppercase tracking-wide text-fg-muted">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-brand-50 font-semibold text-brand-700"
                          : "text-fg-secondary hover:bg-surface-sunken hover:text-fg",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-fg-secondary hover:bg-surface-sunken"
        >
          <ExternalLink className="size-4" />
          View storefront
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-(--color-danger) hover:bg-(--color-danger-soft)"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface-sunken">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>

      {/* Mobile slide-over */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink-950/50 lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-line bg-surface lg:hidden">
            {sidebar}
          </aside>
        </>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-9 place-items-center rounded-md text-fg hover:bg-surface-sunken lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-fg">
                {[user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
                  user?.name ||
                  "Account"}
              </p>
              <p className="text-xs text-fg-muted">{user?.email}</p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">
              {initials(
                [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.name,
              )}
            </span>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

/** Page title block used at the top of every console page. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
