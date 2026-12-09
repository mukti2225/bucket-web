import { NextRequest } from "next/server";
import { z } from "zod";
import { extractZodFieldErrors } from "@/lib/validation/auth";
import {
  jsonError,
  jsonSuccess,
  requireAuthUser,
  resolveAppUser,
} from "@/lib/supabase/server";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter."),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[0-9+\-\s]{8,20}$/.test(val),
      "Nomor WhatsApp / HP tidak valid."
    ),
  birthDate: z.string().trim().optional(),
  gender: z.enum(["L", "P", ""]).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAuthUser(request);
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Data profil tidak valid.",
        extractZodFieldErrors(parsed.error)
      );
    }

    const { name, phone, birthDate, gender } = parsed.data;
    const cleanBirthDate = birthDate || null;
    const cleanGender = gender === "L" || gender === "P" ? gender : null;

    const { error: upsertErr } = await auth.supabase.from("profiles").upsert(
      {
        id: auth.authUser.id,
        name,
        email: auth.authUser.email || "",
        phone: phone || "",
        birth_date: cleanBirthDate,
        gender: cleanGender,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (upsertErr) {
      return jsonError(500, "PROFILE_UPDATE_FAILED", upsertErr.message);
    }

    // Best-effort sync to auth.users metadata when refresh token is available
    if (auth.refreshToken) {
      await auth.supabase.auth
        .setSession({
          access_token: auth.accessToken,
          refresh_token: auth.refreshToken,
        })
        .then(() =>
          auth.supabase.auth.updateUser({
            data: {
              name,
              phone: phone || "",
              birthDate: cleanBirthDate,
              gender: cleanGender,
            },
          })
        )
        .catch(() => {});
    }

    const user = await resolveAppUser(auth.supabase, auth.authUser);
    return jsonSuccess(user);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return jsonError(500, "INTERNAL_ERROR", message);
  }
}
