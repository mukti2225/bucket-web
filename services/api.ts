import { ApiResponse } from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
const ACCESS_TOKEN_KEY = "floretta_access_token";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser contexts
  }
}

export class ApiError extends Error {
  code: string;
  fields?: Record<string, string>;

  constructor(message: string, code = "API_ERROR", fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.fields = fields;
  }
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  endpoint: string,
  body?: unknown,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const token = getAccessToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers as Record<string, string> | undefined),
    };

    const res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      method,
      credentials: "include",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const parsed = isJson ? ((await res.json().catch(() => null)) as ApiResponse<T> | null) : null;

    if (!res.ok) {
      if (res.status === 401) {
        setAccessToken(null);
      }

      if (parsed && parsed.error) {
        return {
          success: false,
          data: null as unknown as T,
          error: parsed.error,
        };
      }

      return {
        success: false,
        data: null as unknown as T,
        error: {
          code: `HTTP_${res.status}`,
          message:
            res.status === 401
              ? "Sesi Anda telah berakhir. Silakan masuk kembali."
              : `Gagal memproses permintaan (${res.statusText || res.status})`,
        },
      };
    }

    if (parsed) {
      return parsed;
    }

    return {
      success: true,
      data: null as unknown as T,
    };
  } catch {
    return {
      success: false,
      data: null as unknown as T,
      error: {
        code: "NETWORK_ERROR",
        message: "Tidak dapat terhubung ke server backend.",
      },
    };
  }
}

export const api = {
  get<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    return request<T>("GET", endpoint, undefined, options);
  },
  post<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> {
    return request<T>("POST", endpoint, body, options);
  },
  put<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> {
    return request<T>("PUT", endpoint, body, options);
  },
  patch<T>(endpoint: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> {
    return request<T>("PATCH", endpoint, body, options);
  },
  delete<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    return request<T>("DELETE", endpoint, undefined, options);
  },
};
