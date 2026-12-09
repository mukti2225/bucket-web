"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useFavoriteStore } from "@/store/favorite.store";
import { useCartStore } from "@/store/cart.store";

export default function AuthInitializer() {
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const syncFavoritesForUser = useFavoriteStore((state) => state.syncForUser);
  const syncCartForUser = useCartStore((state) => state.syncForUser);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    const activeUserId = isAuthenticated && user ? user.id : null;
    syncFavoritesForUser(activeUserId);
    syncCartForUser(activeUserId);
  }, [isAuthenticated, user, syncFavoritesForUser, syncCartForUser]);

  return null;
}
