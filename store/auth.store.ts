import { create } from "zustand";
import { ApiResponse, User } from "@/types";
import {
  authService,
  AuthSessionResponse,
  LoginPayload,
  RegisterPayload,
} from "@/services/auth.service";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  hydrateSession: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<ApiResponse<AuthSessionResponse>>;
  register: (payload: RegisterPayload) => Promise<ApiResponse<AuthSessionResponse>>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

let hydratePromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,

  hydrateSession: async () => {
    if (get().isHydrated) return;
    if (hydratePromise) return hydratePromise;

    hydratePromise = (async () => {
      set({ isLoading: true });
      const res = await authService.getMe();
      if (res.success && res.data) {
        set({
          user: res.data,
          isAuthenticated: true,
          isHydrated: true,
          isLoading: false,
        });
      } else {
        set({
          user: null,
          isAuthenticated: false,
          isHydrated: true,
          isLoading: false,
        });
      }
      hydratePromise = null;
    })();

    return hydratePromise;
  },

  login: async (payload: LoginPayload) => {
    set({ isLoading: true });
    const res = await authService.login(payload);
    if (res.success && res.data?.user) {
      set({
        user: res.data.user,
        isAuthenticated: true,
        isHydrated: true,
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
    return res;
  },

  register: async (payload: RegisterPayload) => {
    set({ isLoading: true });
    const res = await authService.register(payload);
    if (res.success && res.data?.user) {
      set({
        user: res.data.user,
        isAuthenticated: true,
        isHydrated: true,
        isLoading: false,
      });
    } else {
      set({ isLoading: false });
    }
    return res;
  },

  logout: async () => {
    set({ isLoading: true });
    await authService.logout();
    set({
      user: null,
      isAuthenticated: false,
      isHydrated: true,
      isLoading: false,
    });
  },

  setUser: (user: User | null) =>
    set({
      user,
      isAuthenticated: !!user,
    }),
}));
