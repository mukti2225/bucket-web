import { NextRequest } from "next/server";
import { extractZodFieldErrors, forgotPasswordSchema } from "@/lib/validation/auth";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
} from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Alamat email tidak valid.",
        extractZodFieldErrors(parsed.error)
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const supabase = createSupabaseServerClient();

    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: `${appUrl}/login`,
      }
    );

    if (error) {
      return jsonError(400, "FORGOT_PASSWORD_FAILED", error.message);
    }

    return jsonSuccess({
      message: "Jika email terdaftar, instruksi pemulihan telah dikirim.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return jsonError(500, "INTERNAL_ERROR", message);
  }
}
