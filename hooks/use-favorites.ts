"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useFavoriteStore } from "@/store/favorite.store";

export function useFavorites() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();
  const { favoriteIds, toggleForUser } = useFavoriteStore();

  const userId = isAuthenticated && user ? user.id : null;

  const isFavorite = (productId: string): boolean => {
    if (!userId) return false;
    return favoriteIds.includes(productId);
  };

  const toggleFavorite = (productId: string): boolean => {
    if (!userId) {
      router.push(`/login?redirect=${encodeURIComponent(pathname || "/")}`);
      return false;
    }
    toggleForUser(userId, productId);
    return true;
  };

  return {
    favoriteIds: userId ? favoriteIds : [],
    favoriteCount: userId ? favoriteIds.length : 0,
    isFavorite,
    toggleFavorite,
  };
}
