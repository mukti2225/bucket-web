"use client";

import { useAuthStore } from "@/store/auth.store";

export function useAuth() {
  const {
    user,
    isAuthenticated,
    isHydrated,
    isLoading,
    hydrateSession,
    login,
    register,
    logout,
    setUser,
  } = useAuthStore();

  return {
    user,
    isAuthenticated,
    isHydrated,
    isLoading,
    isAdmin: user?.role === "ADMIN",
    hydrateSession,
    login,
    register,
    logout,
    setUser,
  };
}
