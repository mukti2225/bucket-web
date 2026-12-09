"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ShieldCheck,
  Mail,
  Phone,
  CheckCircle2,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { authService } from "@/services/auth.service";
import { User as AppUser } from "@/types";

function ProfileForm({
  user,
  setUser,
}: {
  user: AppUser;
  setUser: (user: AppUser | null) => void;
}) {
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [birthDate, setBirthDate] = useState(user.birthDate || "");
  const [gender, setGender] = useState<"L" | "P" | "">(user.gender || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setFieldErrors({});
    setSaved(false);
    setIsSaving(true);

    const res = await authService.updateProfile({
      name,
      phone: phone || undefined,
      birthDate: birthDate || undefined,
      gender: gender || undefined,
    });

    setIsSaving(false);

    if (res.success && res.data) {
      setUser(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      return;
    }

    if (res.error?.fields) {
      setFieldErrors(res.error.fields);
    }
    setSaveError(res.error?.message || "Gagal menyimpan perubahan profil.");
  };

  const avatarInitial =
    (name || user.email || "U").trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl sm:rounded-3xl border border-[#E8E1DC] bg-white p-6 sm:p-8 shadow-xs">
        <div className="border-b border-[#E8E1DC] pb-4 mb-6">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24211F]">
            Profil Saya
          </h2>
          <p className="text-xs text-[#766F69] mt-0.5">
            Kelola informasi profil dan keamanan akun Anda untuk kemudahan pengiriman hadiah.
          </p>
        </div>

        {saved && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800 animate-in fade-in duration-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Perubahan data profil Anda berhasil disimpan!</span>
          </div>
        )}

        {saveError && (
          <div className="mb-6 rounded-2xl bg-[#B84A4A]/10 border border-[#B84A4A]/20 p-4 text-xs font-semibold text-[#B84A4A]">
            {saveError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: FORM BIODATA */}
          <div className="lg:col-span-8 order-2 lg:order-1">
            <form onSubmit={handleSave} className="space-y-5">
              {/* Nama Lengkap */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#24211F] block">
                  Nama Lengkap <span className="text-[#B84A4A]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className="w-full rounded-xl border border-[#E8E1DC] bg-[#FAF8F5] focus:bg-white px-3.5 py-2.5 text-xs text-[#24211F] outline-none focus:border-[#315C4C] focus:ring-1 focus:ring-[#315C4C] transition"
                />
                {fieldErrors.name && (
                  <p className="text-xs text-[#B84A4A]">{fieldErrors.name}</p>
                )}
              </div>

              {/* Alamat Email */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#24211F] block">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#766F69]" />
                  <input
                    type="email"
                    readOnly
                    value={user.email}
                    className="w-full rounded-xl border border-[#E8E1DC] bg-[#F7F3F0] pl-10 pr-3.5 py-2.5 text-xs text-[#766F69] outline-none cursor-not-allowed"
                  />
                </div>
                <p className="text-[11px] text-[#766F69]">
                  Email mengikuti akun yang sedang masuk.
                </p>
              </div>

              {/* Nomor Telepon / WhatsApp */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#24211F] block">
                  Nomor WhatsApp / HP
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#766F69]" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full rounded-xl border border-[#E8E1DC] bg-[#FAF8F5] focus:bg-white pl-10 pr-3.5 py-2.5 text-xs text-[#24211F] outline-none focus:border-[#315C4C] focus:ring-1 focus:ring-[#315C4C] transition"
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="text-xs text-[#B84A4A]">{fieldErrors.phone}</p>
                )}
                <p className="text-[11px] text-[#766F69]">
                  Digunakan untuk konfirmasi foto QC dan status pengiriman kurir.
                </p>
              </div>

              {/* Tanggal Lahir & Jenis Kelamin */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#24211F] block">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E1DC] bg-[#FAF8F5] focus:bg-white px-3.5 py-2.5 text-xs text-[#24211F] outline-none focus:border-[#315C4C] transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#24211F] block">
                    Jenis Kelamin
                  </label>
                  <div className="flex items-center gap-4 pt-2">
                    <label className="flex items-center gap-2 text-xs text-[#24211F] cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        checked={gender === "L"}
                        onChange={() => setGender("L")}
                        className="text-[#315C4C] focus:ring-[#315C4C]"
                      />
                      <span>Laki-laki</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-[#24211F] cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        checked={gender === "P"}
                        onChange={() => setGender("P")}
                        className="text-[#315C4C] focus:ring-[#315C4C]"
                      />
                      <span>Perempuan</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8E1DC]">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-11 items-center justify-center rounded-full bg-[#315C4C] px-8 text-xs font-semibold text-white shadow-md hover:bg-[#284C3F] disabled:opacity-60 transition cursor-pointer"
                >
                  {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN: AVATAR & KEAMANAN AKUN */}
          <div className="lg:col-span-4 order-1 lg:order-2 space-y-5">
            <div className="rounded-2xl border border-[#E8E1DC] bg-[#FAF8F5] p-5 text-center">
              <div className="relative mx-auto h-24 w-24">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#315C4C] text-[#F7EFE4] text-3xl font-serif font-bold shadow-md">
                  {avatarInitial}
                </div>
              </div>
              <p className="mt-3 text-xs font-semibold text-[#24211F] truncate">
                {name || user.email}
              </p>
              <p className="mt-0.5 text-[11px] text-[#766F69]">
                Peran: {user.role === "ADMIN" ? "Administrator" : "Pelanggan"}
              </p>
            </div>

            {/* Keamanan Akun */}
            <div className="rounded-2xl border border-[#E8E1DC] bg-white p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#24211F] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#315C4C]" />
                <span>Keamanan Akun</span>
              </h4>

              <div className="flex items-center justify-between text-xs pt-1">
                <div>
                  <p className="font-semibold text-[#24211F]">Kata Sandi</p>
                  <p className="text-[11px] text-[#766F69]">
                    Atur ulang melalui email terdaftar
                  </p>
                </div>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#315C4C] hover:underline"
                >
                  Ubah
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountProfilePage() {
  const { user, setUser } = useAuthStore();

  if (!user) return null;

  return <ProfileForm key={user.id} user={user} setUser={setUser} />;
}
