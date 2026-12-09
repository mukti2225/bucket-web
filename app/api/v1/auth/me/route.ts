import { NextRequest } from "next/server";
import {
  clearAuthCookies,
  createSupabaseServerClient,
  extractAccessToken,
  extractRefreshToken,
  jsonError,
  jsonSuccess,
  resolveAppUser,
  setAuthCookies,
} from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const accessToken = extractAccessToken(request);
    const refreshToken = extractRefreshToken(request);

    if (!accessToken && !refreshToken) {
      return jsonError(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    }

    const supabase = createSupabaseServerClient(accessToken || undefined);

    if (accessToken) {
      const { data, error } = await supabase.auth.getUser(accessToken);
      if (!error && data.user) {
        const user = await resolveAppUser(supabase, data.user);
        return jsonSuccess(user);
      }
    }

    if (refreshToken) {
      const { data, error } = await supabase.auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (!error && data.user && data.session) {
        const authedClient = createSupabaseServerClient(data.session.access_token);
        const user = await resolveAppUser(authedClient, data.user);
        const response = jsonSuccess(user);
        setAuthCookies(
          response,
          data.session.access_token,
          data.session.refresh_token
        );
        return response;
      }
    }

    const response = jsonError(
      401,
      "UNAUTHORIZED",
      "Sesi Anda telah berakhir. Silakan masuk kembali."
    );
    clearAuthCookies(response);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return jsonError(500, "INTERNAL_ERROR", message);
  }
}
