import { NextRequest } from "next/server";
import { extractZodFieldErrors, loginSchema } from "@/lib/validation/auth";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
  resolveAppUser,
  setAuthCookies,
} from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Email atau kata sandi tidak valid.",
        extractZodFieldErrors(parsed.error)
      );
    }

    const { email, password } = parsed.data;
    const supabase = createSupabaseServerClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user || !data.session) {
      const msg = error?.message.toLowerCase() || "";
      if (msg.includes("email not confirmed")) {
        return jsonError(
          401,
          "EMAIL_NOT_CONFIRMED",
          "Email Anda belum dikonfirmasi. Silakan cek kotak masuk email Anda."
        );
      }
      return jsonError(
        401,
        "INVALID_CREDENTIALS",
        "Email atau kata sandi salah."
      );
    }

    const authedClient = createSupabaseServerClient(data.session.access_token);
    const user = await resolveAppUser(authedClient, data.user);

    const response = jsonSuccess({
      user,
      accessToken: data.session.access_token,
    });

    setAuthCookies(
      response,
      data.session.access_token,
      data.session.refresh_token
    );

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return jsonError(500, "INTERNAL_ERROR", message);
  }
}
