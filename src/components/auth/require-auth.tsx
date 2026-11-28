"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { hasRole, roleOf } from "@/store/auth-store";
import type { UserRole } from "@/types/domain";

/**
 * Client-side route guard.
 *
 * The session token lives in localStorage, so the server cannot know who is
 * signed in. We wait for the store to hydrate, then redirect if the visitor
 * does not qualify. The API independently rejects unauthorised calls, so this
 * is for the experience, not for security.
 */
export function RequireAuth({
  children,
  roles,
  fallbackHref = "/login",
}: {
  children: React.ReactNode;
  /** When set, the user's active role must be one of these. */
  roles?: UserRole[];
  fallbackHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, isAuthenticated, user } = useAuth();

  // Check membership across both `role` and `active_role`, the way the
  // backend does — a seller browsing as a buyer still reaches /seller.
  const allowed = !roles || hasRole(user, roles);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.replace(`${fallbackHref}?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!allowed) {
      // Send them to the console they do have rather than the home page.
      const home = roleOf(user);
      const target =
        home === "admin" || home === "super_admin" ? "/admin" : home === "seller" ? "/seller" : "/";
      router.replace(target === pathname.split("/").slice(0, 2).join("/") ? "/" : target);
    }
  }, [hydrated, isAuthenticated, allowed, router, pathname, fallbackHref, user]);

  if (!hydrated || !isAuthenticated || !allowed) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-fg-muted" aria-label="Loading" />
      </div>
    );
  }

  return <>{children}</>;
}
