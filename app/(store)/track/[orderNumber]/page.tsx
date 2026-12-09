"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Share2,
  ArrowLeft,
  Calendar,
  MapPin,
  Camera,
  X,
} from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";
import { orderService } from "@/services/order.service";
import { Order } from "@/types";

const STATUS_RANK: Record<Order["status"], number> = {
  MENUNGGU_PEMBAYARAN: 0,
  SEDANG_DIRANGKAI: 2,
  QUALITY_CHECK: 3,
  DIKIRIM: 4,
  SELESAI: 5,
};

export default function OrderTrackingDetailPage() {
  const params = useParams();
  const orderNumber = decodeURIComponent((params?.orderNumber as string) || "");
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showQcModal, setShowQcModal] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!orderNumber) {
        if (active) setIsLoading(false);
        return;
      }
      const res = await orderService.getOrderByNumber(orderNumber);
      if (active && res.success && res.data) {
        setOrder(res.data);
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [orderNumber]);

  const rank = order ? STATUS_RANK[order.status] ?? 0 : 0;

  const timelineStages = [
    {
      title: "Pesanan Diterima",
      desc: "Pesanan telah masuk ke sistem Florétta.",
      isDone: rank >= 0,
      isActive: rank === 0,
    },
    {
      title: "Pembayaran Dikonfirmasi",
      desc: "Pembayaran telah terverifikasi.",
      isDone: rank >= 2,
      isActive: false,
    },
    {
      title: "Sedang Dirangkai",
      desc: "Florist ahli sedang merangkai pesanan Anda.",
      isDone: rank > 2,
      isActive: rank === 2,
    },
    {
      title: "Quality Check (QC)",
      desc: "Rangkaian bunga diperiksa sebelum dikirim.",
      isDone: rank > 3,
      isActive: rank === 3,
    },
    {
      title: "Dalam Pengiriman",
      desc: "Kurir sedang mengantar pesanan menuju alamat penerima.",
      isDone: rank > 4,
      isActive: rank === 4,
    },
    {
      title: "Pesanan Selesai",
      desc: "Pesanan telah diterima dengan baik.",
      isDone: rank >= 5,
      isActive: rank === 5,
    },
  ];

  const handleCopy = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const rawItems = (order?.items || []) as unknown as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFC]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 bg-[#F7F3F0]/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link
                href="/account/orders"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#766F69] hover:text-[#315C4C] mb-1"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Pesanan Saya</span>
              </Link>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24211F]">
                Lacak Pesanan #{orderNumber}
              </h1>
            </div>

            {order && (
              <div className="flex items-center gap-2">
                {order.status === "MENUNGGU_PEMBAYARAN" && (
                  <Link href={`/checkout/payment?orderNumber=${encodeURIComponent(order.orderNumber)}`}>
                    <Button variant="primary" size="sm">
                      Bayar Sekarang
                    </Button>
                  </Link>
                )}
                <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{copied ? "Tautan Disalin!" : "Bagikan"}</span>
                </Button>
              </div>
            )}
          </div>

          {isLoading ? (
            <Card className="p-8 text-center text-xs text-[#766F69]">
              Memuat status pesanan...
            </Card>
          ) : !order ? (
            <Card className="p-10 text-center space-y-3 border border-[#E8E1DC]">
              <p className="font-serif text-lg font-semibold text-[#24211F]">
                Pesanan tidak ditemukan
              </p>
              <p className="text-xs text-[#766F69]">
                Pastikan nomor pesanan benar atau Anda masuk menggunakan akun yang membuat pesanan.
              </p>
              <div className="pt-2">
                <Link href="/account/orders">
                  <Button variant="primary" size="md">
                    Lihat Pesanan Saya
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 space-y-6">
                <Card className="p-6 border border-[#E8E1DC]">
                  <div className="flex items-center justify-between border-b border-[#E8E1DC] pb-4 mb-5">
                    <h2 className="font-serif text-lg font-semibold text-[#24211F]">
                      Status Pengiriman
                    </h2>
                    <Badge variant={order.status === "SELESAI" ? "success" : "warning"}>
                      {order.status}
                    </Badge>
                  </div>

                  <div className="space-y-5">
                    {timelineStages.map((stage, idx) => (
                      <div key={stage.title} className="flex gap-3.5">
                        <div className="flex flex-col items-center">
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs ${
                              stage.isDone
                                ? "border-[#315C4C] bg-[#315C4C] text-white"
                                : stage.isActive
                                ? "border-[#C58A32] bg-[#C58A32]/15 text-[#C58A32]"
                                : "border-[#E8E1DC] bg-white text-[#766F69]"
                            }`}
                          >
                            {stage.isDone ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                          </div>
                          {idx < timelineStages.length - 1 && (
                            <div className="w-px flex-1 bg-[#E8E1DC] my-1 min-h-5" />
                          )}
                        </div>
                        <div className="pb-2">
                          <p className="text-xs font-semibold text-[#24211F]">
                            {stage.title}
                          </p>
                          <p className="text-[11px] text-[#766F69] mt-0.5">
                            {stage.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {order.qcPhotoUrl && (
                  <Card className="p-6 border border-[#E8E1DC] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-base font-semibold text-[#24211F] flex items-center gap-2">
                        <Camera className="h-4 w-4 text-[#315C4C]" />
                        <span>Foto Quality Check (QC)</span>
                      </h3>
                      {order.qcPhotoTimestamp && (
                        <span className="text-[11px] text-[#766F69]">
                          {order.qcPhotoTimestamp}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQcModal(true)}
                      className="relative h-56 w-full overflow-hidden rounded-xl border border-[#E8E1DC] block cursor-pointer"
                    >
                      <Image
                        src={order.qcPhotoUrl}
                        alt={`Foto QC ${order.orderNumber}`}
                        fill
                        className="object-cover"
                      />
                    </button>
                  </Card>
                )}
              </div>

              <div className="space-y-4">
                <Card className="p-5 border border-[#E8E1DC] space-y-3 text-xs">
                  <h3 className="font-serif text-base font-semibold text-[#24211F]">
                    Detail Pengiriman
                  </h3>
                  <div className="space-y-2 text-[#766F69]">
                    <p className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-[#315C4C] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#24211F] block">
                          {order.recipient?.name}
                        </strong>
                        {order.recipient?.address}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#315C4C] shrink-0" />
                      <span>
                        {order.delivery?.date} ({order.delivery?.timeSlot})
                      </span>
                    </p>
                  </div>
                </Card>

                <Card className="p-5 border border-[#E8E1DC] space-y-3 text-xs">
                  <h3 className="font-serif text-base font-semibold text-[#24211F]">
                    Ringkasan Item
                  </h3>
                  <div className="space-y-2.5 divide-y divide-[#E8E1DC]">
                    {rawItems.map((it, idx) => {
                      const product = it.product as Record<string, unknown> | undefined;
                      const variant = it.selectedVariant as Record<string, unknown> | undefined;
                      const itemName = String(it.name || product?.name || "Rangkaian Bunga");
                      const variantName = String(it.variantName || variant?.name || "Regular");
                      const qty = Number(it.quantity || 1);
                      const price = Number(it.variantPrice || variant?.price || 0);
                      return (
                        <div key={idx} className="pt-2 first:pt-0 flex justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#24211F]">{itemName}</p>
                            <p className="text-[11px] text-[#766F69]">
                              {qty} × {variantName}
                            </p>
                          </div>
                          <span className="font-semibold text-[#24211F]">
                            {formatCurrency(price * qty)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-[#E8E1DC] pt-3 flex justify-between font-bold text-sm text-[#315C4C]">
                    <span>Total</span>
                    <span>{formatCurrency(order.total)}</span>
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      {showQcModal && order?.qcPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowQcModal(false)}
            className="fixed inset-0 bg-black/60"
          />
          <div className="relative z-10 max-w-xl w-full rounded-2xl bg-white p-4">
            <button
              type="button"
              onClick={() => setShowQcModal(false)}
              className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-[#24211F]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="relative h-96 w-full overflow-hidden rounded-xl">
              <Image
                src={order.qcPhotoUrl}
                alt={`Foto QC ${order.orderNumber}`}
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
