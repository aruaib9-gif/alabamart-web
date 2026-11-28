import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Brand panel — decorative, hidden on small screens */}
      <aside className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-500 via-brand-600 to-plum-700 p-10 text-white lg:flex">
        <Logo href="/" tone="inverse" />
        <div>
          <h2 className="max-w-md text-3xl font-bold leading-tight">
            Nigeria&apos;s marketplace for electronics and everyday goods.
          </h2>
          <p className="mt-4 max-w-md text-white/85">
            Thousands of verified sellers at Alaba International Market and beyond. Pay on
            delivery, nationwide shipping, 7-day returns.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/90">
            {[
              "Track every order from one place",
              "Save addresses for one-tap checkout",
              "Keep a wishlist across your devices",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-white/20 text-2xs">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">
          © {new Date().getFullYear()} Alaba Marketplace. All rights reserved.
        </p>
      </aside>

      <main className="flex flex-col bg-surface">
        <header className="flex items-center justify-between gap-3 p-5">
          <span className="lg:hidden">
            <Logo />
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="text-sm text-fg-muted hover:text-brand-600 lg:hidden">
              Back to shop
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center p-5 sm:p-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
