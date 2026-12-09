"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useEffect } from "react";
import {
  ArrowLeft,
  QrCode,
  Building2,
  ShieldCheck,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { useCheckoutStore } from "@/store/checkout.store";
import { useAuthStore } from "@/store/auth.store";
import { orderService } from "@/services/order.service";
import { Order } from "@/types";

function CheckoutPaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderNumberParam = searchParams.get("orderNumber") || "";

  const { paymentMethod } = useCheckoutStore();
  const { isAuthenticated, isHydrated } = useAuthStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState(paymentMethod || "qris");
  const [isVerifying, setIsVerifying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      const target = orderNumberParam
        ? `/checkout/payment?orderNumber=${encodeURIComponent(orderNumberParam)}`
        : "/checkout/payment";
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [isHydrated, isAuthenticated, orderNumberParam, router]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!orderNumberParam) {
        if (active) setIsLoadingOrder(false);
        return;
      }
      const res = await orderService.getOrderByNumber(orderNumberParam);
      if (active && res.success && res.data) {
        setOrder(res.data);
      }
      if (active) setIsLoadingOrder(false);
    })();
    return () => {
      active = false;
    };
  }, [orderNumberParam]);

  const total = order?.total || 0;
  const orderNumber = order?.orderNumber || orderNumberParam;

  const handleCopyVa = (vaNumber: string) => {
    navigator.clipboard?.writeText(vaNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulatePayment = async () => {
    if (!orderNumber) {
      setPaymentError("Nomor pesanan tidak ditemukan.");
      return;
    }

    setPaymentError(null);
    setIsVerifying(true);

    const res = await orderService.confirmPayment(orderNumber);
    if (!res.success) {
      setIsVerifying(false);
      setPaymentError(
        res.error?.message || "Gagal mengonfirmasi pembayaran. Silakan coba lagi."
      );
      return;
    }

    setIsVerifying(false);
    router.push(`/checkout/success?orderNumber=${encodeURIComponent(orderNumber)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFC]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 bg-[#F7F3F0]/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-6">
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#766F69] hover:text-[#315C4C]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Lihat Daftar Pesanan Saya</span>
            </Link>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24211F] mt-1">
              Pembayaran Aman
            </h1>
            <p className="text-xs text-[#766F69] mt-0.5">
              {orderNumber
                ? `Pesanan #${orderNumber} sudah tersimpan. Selesaikan pembayaran agar bunga segera dirangkai.`
                : "Selesaikan pembayaran agar bunga dapat dirangkai tepat waktu."}
            </p>
            {paymentError && (
              <div className="mt-3 rounded-xl border border-[#B84A4A]/20 bg-[#B84A4A]/10 p-3 text-xs text-[#B84A4A]">
                {paymentError}
              </div>
            )}
          </div>

          {isLoadingOrder ? (
            <Card className="p-8 text-center text-xs text-[#766F69]">
              Memuat tagihan pesanan...
            </Card>
          ) : !order ? (
            <Card className="p-8 text-center space-y-3 border border-[#E8E1DC] bg-white">
              <p className="font-serif text-lg font-semibold text-[#24211F]">
                Pesanan tidak ditemukan
              </p>
              <p className="text-xs text-[#766F69]">
                Silakan cek daftar pesanan Anda di halaman akun untuk melanjutkan pembayaran.
              </p>
              <div className="pt-2">
                <Link href="/account/orders">
                  <Button variant="primary" size="md">
                    Ke Pesanan Saya
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-6">
              <Card className="p-6 border border-[#E8E1DC] bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E1DC] pb-4">
                  <div>
                    <span className="text-xs text-[#766F69]">Total Tagihan Pembayaran</span>
                    <p className="font-serif text-3xl font-bold text-[#315C4C] mt-0.5">
                      {formatCurrency(total)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-[#C58A32] animate-ping" />
                    <Badge variant="warning">
                      {order.status === "MENUNGGU_PEMBAYARAN"
                        ? "Menunggu Pembayaran"
                        : order.status}
                    </Badge>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  <p className="text-xs font-semibold text-[#24211F]">
                    Pilih Saluran Pembayaran:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedMethod("qris")}
                      className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                        selectedMethod === "qris"
                          ? "border-[#315C4C] bg-[#315C4C]/5 ring-1 ring-[#315C4C]"
                          : "border-[#E8E1DC] bg-white hover:border-[#315C4C]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#315C4C]/10 text-[#315C4C]">
                          <QrCode className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-[#24211F]">QRIS Instant</p>
                          <p className="text-[10px] text-[#766F69]">GoPay, OVO, ShopeePay, Dana</p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod("bca_va")}
                      className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                        selectedMethod === "bca_va"
                          ? "border-[#315C4C] bg-[#315C4C]/5 ring-1 ring-[#315C4C]"
                          : "border-[#E8E1DC] bg-white hover:border-[#315C4C]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-[#24211F]">BCA Virtual Account</p>
                          <p className="text-[10px] text-[#766F69]">Verifikasi Otomatis 24 Jam</p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-[#F7F3F0] p-6 border border-[#E8E1DC]">
                  {selectedMethod === "qris" ? (
                    <div className="flex flex-col items-center text-center space-y-4">
                      <p className="text-xs font-semibold text-[#24211F]">
                        Pindai Kode QRIS di bawah ini dengan aplikasi perbankan atau e-wallet Anda:
                      </p>

                      <div className="p-4 bg-white rounded-2xl shadow-sm border border-[#E8E1DC]">
                        <div className="relative h-48 w-48 mx-auto flex items-center justify-center bg-white">
                          <svg className="w-full h-full text-[#24211F]" viewBox="0 0 100 100" fill="currentColor">
                            <path d="M0,0 h30 v30 h-30 z M5,5 v20 h20 v-20 z M10,10 h10 v10 h-10 z" />
                            <path d="M70,0 h30 v30 h-30 z M75,5 v20 h20 v-20 z M80,10 h10 v10 h-10 z" />
                            <path d="M0,70 h30 v30 h-30 z M5,75 v20 h20 v-20 z M10,80 h10 v10 h-10 z" />
                            <rect x="40" y="10" width="10" height="10" />
                            <rect x="55" y="15" width="10" height="10" />
                            <rect x="35" y="35" width="10" height="10" />
                            <rect x="50" y="35" width="15" height="15" />
                            <rect x="10" y="45" width="10" height="10" />
                            <rect x="25" y="55" width="10" height="10" />
                            <rect x="40" y="65" width="10" height="10" />
                            <rect x="70" y="55" width="10" height="10" />
                            <rect x="85" y="70" width="15" height="15" />
                            <rect x="65" y="80" width="10" height="15" />
                          </svg>
                        </div>
                        <p className="mt-2 text-[10px] font-bold tracking-widest text-[#315C4C]">
                          FLORÉTTA INDONESIA
                        </p>
                      </div>

                      <div className="text-[11px] text-[#766F69] flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#3F7D5A]" />
                        <span>Nominal {formatCurrency(total)} akan terisi otomatis.</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-[#24211F]">
                        Nomor Virtual Account BCA:
                      </p>
                      <div className="flex items-center justify-between rounded-xl bg-white p-4 border border-[#E8E1DC]">
                        <div>
                          <p className="text-[10px] text-[#766F69]">Nomor Rekening VA</p>
                          <p className="font-mono text-lg font-bold text-[#24211F] tracking-wider">
                            8801 0812 3456 7890
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyVa("8801081234567890")}
                          className="gap-1.5"
                        >
                          {copied ? <Check className="h-3.5 w-3.5 text-[#3F7D5A]" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copied ? "Disalin!" : "Salin"}</span>
                        </Button>
                      </div>
                      <p className="text-[11px] text-[#766F69]">
                        Lakukan transfer tepat sebesar <span className="font-semibold text-[#24211F]">{formatCurrency(total)}</span>. Pesanan otomatis dikonfirmasi dalam hitungan detik.
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-6">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full gap-2 shadow-lg"
                    isLoading={isVerifying}
                    onClick={handleSimulatePayment}
                  >
                    <span>Saya Sudah Bayar</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FFFDFC] text-xs text-[#766F69]">
          Memuat halaman pembayaran...
        </div>
      }
    >
      <CheckoutPaymentContent />
    </Suspense>
  );
}
