import { create } from "zustand";
import { api } from "@/services/api";

interface FavoriteState {
  favoriteIds: string[];
  activeUserId: string | null;
  syncForUser: (userId: string | null) => Promise<void>;
  toggleForUser: (userId: string, productId: string) => Promise<void>;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  favoriteIds: [],
  activeUserId: null,

  syncForUser: async (userId) => {
    if (!userId) {
      set({ favoriteIds: [], activeUserId: null });
      return;
    }
    if (get().activeUserId === userId) return;
    set({ activeUserId: userId });

    const res = await api.get<string[]>("/favorites");
    if (res.success && Array.isArray(res.data)) {
      set({ favoriteIds: res.data, activeUserId: userId });
    } else {
      set({ favoriteIds: [], activeUserId: userId });
    }
  },

  toggleForUser: async (userId, productId) => {
    const current = get().favoriteIds;
    const exists = current.includes(productId);
    const optimistic = exists
      ? current.filter((id) => id !== productId)
      : [...current, productId];

    set({ favoriteIds: optimistic, activeUserId: userId });
    const res = await api.post<{ productId: string; favorited: boolean }>(
      "/favorites",
      { productId }
    );
    if (!res.success) {
      set({ favoriteIds: current });
    }
  },
}));
