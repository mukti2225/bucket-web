"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search, Package } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function TrackOrderLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = orderNumber.trim();
    if (!trimmed) {
      setError("Masukkan nomor pesanan terlebih dahulu.");
      return;
    }
    setError(null);
    router.push(`/track/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFC]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-20 bg-[#F7F3F0]/30">
        <div className="mx-auto max-w-lg px-4 sm:px-6">
          <Card className="p-8 border border-[#E8E1DC] bg-white shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#315C4C]/10 text-[#315C4C]">
                <Package className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24211F]">
                Lacak Pesanan
              </h1>
              <p className="text-xs text-[#766F69]">
                Masukkan nomor pesanan Anda untuk melihat status pengerjaan, foto QC, dan pengiriman.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Nomor Pesanan"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Contoh: FD261209-50390"
                error={error || undefined}
              />
              <Button type="submit" variant="primary" size="lg" className="w-full gap-2">
                <Search className="h-4 w-4" />
                <span>Cek Status Pesanan</span>
              </Button>
            </form>

            <div className="border-t border-[#E8E1DC] pt-4 text-center">
              <Link
                href="/account/orders"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315C4C] hover:underline"
              >
                <span>Atau lihat langsung di Pesanan Saya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
