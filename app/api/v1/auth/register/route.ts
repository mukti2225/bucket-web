import { NextRequest } from "next/server";
import { extractZodFieldErrors, registerSchema } from "@/lib/validation/auth";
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
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Data pendaftaran tidak valid.",
        extractZodFieldErrors(parsed.error)
      );
    }

    const { name, email, phone, password } = parsed.data;
    const supabase = createSupabaseServerClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          phone: phone || "",
          role: "CUSTOMER",
        },
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already registered") || msg.includes("already exists")) {
        return jsonError(409, "EMAIL_EXISTS", "Email sudah terdaftar.", {
          email: "Email sudah digunakan oleh akun lain.",
        });
      }
      return jsonError(400, "REGISTER_FAILED", error.message);
    }

    if (!data.user) {
      return jsonError(500, "REGISTER_FAILED", "Gagal membuat akun pengguna.");
    }

    let session = data.session;

    if (!session) {
      const signInRes = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (!signInRes.error && signInRes.data.session) {
        session = signInRes.data.session;
      }
    }

    if (!session) {
      return jsonError(
        400,
        "EMAIL_CONFIRMATION_ENABLED",
        "Supabase masih mengaktifkan konfirmasi email. Matikan 'Confirm email' di Supabase Dashboard (Authentication → Providers → Email) agar user bisa langsung login setelah daftar."
      );
    }

    const authedClient = createSupabaseServerClient(session.access_token);
    await authedClient.from("profiles").upsert(
      {
        id: data.user.id,
        name,
        email,
        phone: phone || "",
        role: "CUSTOMER",
      },
      { onConflict: "id" }
    );

    const user = await resolveAppUser(authedClient, data.user);
    const response = jsonSuccess(
      {
        user,
        accessToken: session.access_token,
      },
      201
    );

    setAuthCookies(
      response,
      session.access_token,
      session.refresh_token
    );

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return jsonError(500, "INTERNAL_ERROR", message);
  }
}
