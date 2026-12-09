"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth.store";
import { extractZodFieldErrors, loginSchema } from "@/lib/validation/auth";

function getSafeRedirectPath(rawRedirect: string | null, role?: "CUSTOMER" | "ADMIN"): string {
  if (rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")) {
    return rawRedirect;
  }
  return role === "ADMIN" ? "/admin" : "/account";
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const { user, isAuthenticated, isHydrated, login } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isHydrated && isAuthenticated && user) {
      router.replace(getSafeRedirectPath(redirectParam, user.role));
    }
  }, [isHydrated, isAuthenticated, user, redirectParam, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setIsSubmitting(true);
    const res = await login(parsed.data);
    setIsSubmitting(false);

    if (!res.success || !res.data?.user) {
      if (res.error?.fields) {
        setFieldErrors(res.error.fields);
      }
      setFormError(
        res.error?.message || "Gagal masuk. Periksa kembali email dan kata sandi Anda."
      );
      return;
    }

    router.replace(getSafeRedirectPath(redirectParam, res.data.user.role));
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#FFFDFC] py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#766F69] hover:text-[#315C4C] transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </Link>

        {/* Brand Logo */}
        <div className="flex justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#315C4C] text-[#F7EFE4] shadow-sm">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 7.5V12m4.5 0a4.5 4.5 0 1 1-4.5 4.5M16.5 12H12m-4.5 0a4.5 4.5 0 1 0 4.5 4.5M7.5 12H12m0 4.5V21" />
            </svg>
          </div>
        </div>

        <h2 className="mt-4 text-center font-serif text-3xl font-semibold tracking-tight text-[#24211F]">
          Masuk ke Akun Anda
        </h2>
        <p className="mt-2 text-center text-sm text-[#766F69]">
          Kelola pesanan bunga dan simpan tanggal penting orang terkasih.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl border border-[#E8E1DC] bg-white p-8 shadow-sm sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-[#B84A4A]/10 border border-[#B84A4A]/20 p-3 text-xs text-[#B84A4A]"
              >
                {formError}
              </div>
            )}

            <Input
              label="Alamat Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              error={fieldErrors.email}
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#24211F]"
                >
                  Kata Sandi <span className="text-[#B84A4A]">*</span>
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-[#315C4C] hover:underline"
                >
                  Lupa kata sandi?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                error={fieldErrors.password}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              Masuk Sekarang
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-[#766F69]">
            Belum memiliki akun?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#315C4C] hover:underline"
            >
              Daftar Akun Baru
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FFFDFC] text-xs text-[#766F69]">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
