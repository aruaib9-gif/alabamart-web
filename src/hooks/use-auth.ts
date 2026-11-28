"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { auth as authApi } from "@/lib/api";
import { isAdmin, isSeller, normaliseUser, roleOf, useAuthStore } from "@/store/auth-store";

export function useAuth() {
  const router = useRouter();
  const { token, user: storedUser, hydrated, signIn, signOut } = useAuthStore();
  // Sessions saved before ids were normalised still have `id: null`.
  const user = useMemo(() => normaliseUser(storedUser), [storedUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // A failed server sign-out must not trap the user in a signed-in UI.
    }
    signOut();
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  }, [router, signOut]);

  return {
    user,
    token,
    hydrated,
    isAuthenticated: Boolean(token),
    role: roleOf(user),
    isAdmin: isAdmin(user),
    isSeller: isSeller(user),
    signIn,
    logout,
  };
}
