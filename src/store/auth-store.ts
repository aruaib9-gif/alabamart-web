"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { registerTokenBridge } from "@/lib/api/client";
import type { AuthSession, AuthUser, UserRole } from "@/types/domain";

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  /** True once the persisted state has been read, so guards don't flash. */
  hydrated: boolean;

  signIn: (session: AuthSession) => void;
  signOut: () => void;
  setUser: (user: AuthUser) => void;
  setTokens: (token: string, refreshToken: string | null) => void;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      user: null,
      hydrated: false,

      signIn: ({ token, refreshToken, user }) => set({ token, refreshToken, user }),
      signOut: () => set({ token: null, refreshToken: null, user: null }),
      setUser: (user) => set({ user }),
      setTokens: (token, refreshToken) => set({ token, refreshToken }),
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "alabamart.auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token, refreshToken: s.refreshToken, user: s.user }),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

/**
 * Hand the API client a way to read and refresh tokens. Done once at module
 * load so the client never has to import the store (which would be a cycle).
 */
registerTokenBridge({
  getToken: () => useAuthStore.getState().token,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onRefreshed: (token, refreshToken) => useAuthStore.getState().setTokens(token, refreshToken),
  onRefreshFailed: () => {
    useAuthStore.getState().signOut();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
  },
});

/**
 * Every role the account can act under.
 *
 * `role` is what the account was granted; `active_role` is what it is acting
 * as right now, and the two are independent — a seller browsing the shop has
 * `role: "seller"` with `active_role: "user"`. The backend grants access when
 * *either* qualifies, so the UI does the same.
 */
export function rolesOf(user: AuthUser | null): string[] {
  if (!user) return [];
  return [user.role, user.active_role]
    .filter((r): r is string => typeof r === "string" && r.length > 0)
    .map((r) => r.toLowerCase());
}

/** The role to treat as primary when routing after sign-in. */
export function roleOf(user: AuthUser | null): UserRole | null {
  const roles = rolesOf(user);
  if (roles.length === 0) return null;
  // Most-privileged wins, so an admin acting as a buyer still lands in /admin.
  for (const candidate of ADMIN_ROLES) {
    if (roles.includes(candidate)) return candidate as UserRole;
  }
  if (roles.includes("seller")) return "seller";
  if (roles.includes("delivery_company")) return "delivery_company";
  if (roles.includes("driver")) return "driver";
  return "user";
}

/**
 * The login payload carries the account id in `_id` and sends `id: null`.
 * Every screen reads `user.id`, so fill it in once here.
 */
export function normaliseUser<T extends AuthUser | null | undefined>(user: T): T {
  if (!user) return user;
  const withUnderscore = user as AuthUser & { _id?: number | string };
  if (user.id !== null && user.id !== undefined && user.id !== "") return user;
  return withUnderscore._id !== undefined ? ({ ...user, id: withUnderscore._id } as T) : user;
}

/** Note the underscore: the backend sends `super_admin`, never `superadmin`. */
const ADMIN_ROLES = ["super_admin", "admin"] as const;

export function hasRole(user: AuthUser | null, allowed: readonly string[]): boolean {
  const roles = rolesOf(user);
  return allowed.some((candidate) => roles.includes(candidate.toLowerCase()));
}

export function isAdmin(user: AuthUser | null): boolean {
  return hasRole(user, ADMIN_ROLES);
}

export function isSeller(user: AuthUser | null): boolean {
  return hasRole(user, ["seller"]);
}
