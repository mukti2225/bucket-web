import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Alamat email wajib diisi.")
    .email("Format alamat email tidak valid."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .min(8, "Kata sandi minimal 8 karakter."),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama lengkap wajib diisi.")
    .min(2, "Nama lengkap minimal 2 karakter."),
  email: z
    .string()
    .trim()
    .min(1, "Alamat email wajib diisi.")
    .email("Format alamat email tidak valid."),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[0-9+\-\s]{9,16}$/.test(val),
      "Nomor WhatsApp / HP tidak valid."
    ),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .min(8, "Kata sandi minimal 8 karakter."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Alamat email wajib diisi.")
    .email("Format alamat email tidak valid."),
});

export function extractZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
