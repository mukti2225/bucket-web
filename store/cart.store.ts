import { create } from "zustand";
import { api } from "@/services/api";

export interface CartLineItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  variantName: string;
  variantPrice: number;
  addons: { id: string; name: string; price: number }[];
  quantity: number;
  floristNote?: string;
}

interface CartStoreState {
  items: CartLineItem[];
  activeUserId: string | null;
  isOpen: boolean;
  syncForUser: (userId: string | null) => Promise<void>;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (
    userId: string,
    item: Omit<CartLineItem, "id">,
    options?: { openDrawer?: boolean }
  ) => Promise<void>;
  removeItem: (userId: string | null, id: string) => Promise<void>;
  updateQuantity: (userId: string | null, id: string, delta: number) => Promise<void>;
  clearCart: (userId: string | null) => Promise<void>;
  totalAmount: () => number;
  totalCount: () => number;
}

export const useCartStore = create<CartStoreState>((set, get) => ({
  items: [],
  activeUserId: null,
  isOpen: false,

  syncForUser: async (userId) => {
    if (!userId) {
      set({ items: [], activeUserId: null, isOpen: false });
      return;
    }
    if (get().activeUserId === userId) return;
    set({ activeUserId: userId });

    const res = await api.get<CartLineItem[]>("/cart");
    if (res.success && Array.isArray(res.data)) {
      set({ items: res.data, activeUserId: userId });
    } else {
      set({ items: [], activeUserId: userId });
    }
  },

  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

  addItem: async (userId, item, options) => {
    const shouldOpen = options?.openDrawer ?? true;
    const tempId = `temp-${Date.now()}`;

    set((state) => {
      const existingIndex = state.items.findIndex(
        (i) =>
          i.productId === item.productId &&
          i.variantName === item.variantName &&
          JSON.stringify(i.addons) === JSON.stringify(item.addons) &&
          (i.floristNote || "") === (item.floristNote || "")
      );

      let nextItems: CartLineItem[];
      if (existingIndex > -1) {
        nextItems = [...state.items];
        nextItems[existingIndex] = {
          ...nextItems[existingIndex],
          quantity: nextItems[existingIndex].quantity + item.quantity,
        };
      } else {
        nextItems = [...state.items, { ...item, id: tempId }];
      }

      return {
        items: nextItems,
        activeUserId: userId,
        isOpen: shouldOpen ? true : state.isOpen,
      };
    });

    const res = await api.post<CartLineItem>("/cart", item);
    if (res.success && res.data) {
      const saved = res.data;
      set((state) => {
        const hasSaved = state.items.some((i) => i.id === saved.id);
        const nextItems = hasSaved
          ? state.items
              .filter((i) => i.id !== tempId)
              .map((i) => (i.id === saved.id ? saved : i))
          : state.items.map((i) => (i.id === tempId ? saved : i));
        return { items: nextItems, activeUserId: userId };
      });
    }
  },

  removeItem: async (userId, id) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
    if (userId) {
      await api.delete(`/cart?id=${encodeURIComponent(id)}`);
    }
  },

  updateQuantity: async (userId, id, delta) => {
    const target = get().items.find((i) => i.id === id);
    if (!target) return;
    const newQty = Math.max(0, target.quantity + delta);

    set((state) => ({
      items:
        newQty === 0
          ? state.items.filter((item) => item.id !== id)
          : state.items.map((item) =>
              item.id === id ? { ...item, quantity: newQty } : item
            ),
    }));

    if (userId) {
      await api.patch("/cart", { id, quantity: newQty });
    }
  },

  clearCart: async (userId) => {
    set({ items: [] });
    if (userId) {
      await api.delete("/cart");
    }
  },

  totalAmount: () => {
    return get().items.reduce((sum, item) => {
      const addonsTotal = item.addons.reduce((a, b) => a + b.price, 0);
      return sum + (item.variantPrice + addonsTotal) * item.quantity;
    }, 0);
  },

  totalCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },
}));
