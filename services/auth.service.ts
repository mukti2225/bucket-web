import { api, setAccessToken } from "./api";
import { ApiResponse, User } from "@/types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone?: string;
  birthDate?: string;
  gender?: "L" | "P" | "";
}

export interface AuthSessionResponse {
  user: User;
  accessToken?: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<AuthSessionResponse>> {
    const res = await api.post<AuthSessionResponse>("/auth/login", payload);
    if (res.success && res.data?.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  async register(payload: RegisterPayload): Promise<ApiResponse<AuthSessionResponse>> {
    const res = await api.post<AuthSessionResponse>("/auth/register", payload);
    if (res.success && res.data?.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return res;
  },

  async getMe(): Promise<ApiResponse<User>> {
    return api.get<User>("/auth/me");
  },

  async logout(): Promise<ApiResponse<null>> {
    const res = await api.post<null>("/auth/logout");
    setAccessToken(null);
    return res;
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<ApiResponse<{ message?: string }>> {
    return api.post<{ message?: string }>("/auth/forgot-password", payload);
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<ApiResponse<User>> {
    return api.patch<User>("/auth/profile", payload);
  },
};
