import { createClient, SupabaseClient, User as SupabaseAuthUser } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { User } from "@/types";

export const ACCESS_COOKIE_NAME = "floretta_sb_access_token";
export const REFRESH_COOKIE_NAME = "floretta_sb_refresh_token";

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    );
  }

  return { url, key };
}

export function createSupabaseServerClient(accessToken?: string): SupabaseClient {
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    ...(accessToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        }
      : {}),
  });
}

export function extractAccessToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return request.cookies.get(ACCESS_COOKIE_NAME)?.value || null;
}

export function extractRefreshToken(request: NextRequest): string | null {
  return request.cookies.get(REFRESH_COOKIE_NAME)?.value || null;
}

export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken?: string
): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function resolveAppUser(
  supabase: SupabaseClient,
  authUser: SupabaseAuthUser
): Promise<User> {
  const metadata = (authUser.user_metadata || {}) as Record<string, unknown>;
  const fallbackName =
    (typeof metadata.name === "string" && metadata.name.trim()) ||
    authUser.email?.split("@")[0] ||
    "Pelanggan";
  const fallbackPhone = typeof metadata.phone === "string" ? metadata.phone : "";
  const fallbackRole = metadata.role === "ADMIN" ? "ADMIN" : "CUSTOMER";
  const fallbackBirthDate =
    typeof metadata.birthDate === "string" && metadata.birthDate ? metadata.birthDate : undefined;
  const fallbackGender =
    metadata.gender === "L" || metadata.gender === "P" ? metadata.gender : undefined;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, name, email, phone, role, avatar_url, birth_date, gender")
    .eq("id", authUser.id)
    .maybeSingle();

  if (!error && profile) {
    return {
      id: profile.id,
      name: profile.name || fallbackName,
      email: profile.email || authUser.email || "",
      phone: profile.phone || fallbackPhone,
      role: profile.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
      avatarUrl: profile.avatar_url || undefined,
      birthDate: profile.birth_date || fallbackBirthDate,
      gender:
        profile.gender === "L" || profile.gender === "P"
          ? profile.gender
          : fallbackGender,
    };
  }

  return {
    id: authUser.id,
    name: fallbackName,
    email: authUser.email || "",
    phone: fallbackPhone,
    role: fallbackRole,
    birthDate: fallbackBirthDate,
    gender: fallbackGender,
  };
}

export function jsonSuccess<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      data: null,
      error: {
        code,
        message,
        ...(fields ? { fields } : {}),
      },
    },
    { status }
  );
}

export async function requireAuthUser(request: NextRequest): Promise<
  | {
      ok: true;
      supabase: SupabaseClient;
      authUser: SupabaseAuthUser;
      appUser: User;
      accessToken: string;
      refreshToken: string | null;
    }
  | { ok: false; response: NextResponse }
> {
  const accessToken = extractAccessToken(request);
  const refreshToken = extractRefreshToken(request);

  if (!accessToken && !refreshToken) {
    return {
      ok: false,
      response: jsonError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu."),
    };
  }

  if (accessToken) {
    const supabase = createSupabaseServerClient(accessToken);
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (!error && data.user) {
      const appUser = await resolveAppUser(supabase, data.user);
      return {
        ok: true,
        supabase,
        authUser: data.user,
        appUser,
        accessToken,
        refreshToken,
      };
    }
  }

  if (refreshToken) {
    const baseClient = createSupabaseServerClient();
    const { data, error } = await baseClient.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (!error && data.user && data.session) {
      const authedClient = createSupabaseServerClient(data.session.access_token);
      const appUser = await resolveAppUser(authedClient, data.user);
      return {
        ok: true,
        supabase: authedClient,
        authUser: data.user,
        appUser,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      };
    }
  }

  return {
    ok: false,
    response: jsonError(
      401,
      "UNAUTHORIZED",
      "Sesi Anda telah berakhir. Silakan masuk kembali."
    ),
  };
}

export async function requireAdminUser(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth;
  if (auth.appUser.role !== "ADMIN") {
    return {
      ok: false as const,
      response: jsonError(403, "FORBIDDEN", "Akses khusus Administrator."),
    };
  }
  return auth;
}

export function mapProductRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.category),
    price: Number(row.price || 0),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    rating: Number(row.rating || 5.0),
    reviewsCount: Number(row.reviews_count || 0),
    badge: row.badge ? String(row.badge) : undefined,
    shortDescription: String(row.short_description || ""),
    description: String(row.description || ""),
    flowerComposition: Array.isArray(row.flower_composition) ? row.flower_composition : [],
    images: Array.isArray(row.images) ? row.images : [],
    color: String(row.color || "pink"),
    colorName: String(row.color_name || "Pink"),
    occasions: Array.isArray(row.occasions) ? row.occasions : [],
    variants: Array.isArray(row.variants) ? row.variants : [],
    addons: Array.isArray(row.addons) ? row.addons : [],
    stock: Number(row.stock ?? 0),
    isFreshGuarantee: Boolean(row.is_fresh_guarantee ?? true),
    sameDayDelivery: Boolean(row.same_day_delivery ?? true),
  };
}
