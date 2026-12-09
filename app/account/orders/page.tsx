"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { orderService } from "@/services/order.service";
import { Order } from "@/types";
import { 
  ShoppingBag, 
  Search, 
  Camera, 
  Truck, 
  CheckCircle2, 
  Clock, 
  X, 
  Sparkles,
  ArrowRight,
  ExternalLink,
  MessageCircle,
  RotateCcw
} from "lucide-react";
import { formatCurrency } from "@/utils/currency";

interface OrderItem {
  id: string;
  orderNumber: string;
  date: string;
  status: "MENUNGGU_BAYAR" | "SEDANG_DIRANGKAI" | "DIKIRIM" | "SELESAI" | "BATAL";
  statusLabel: string;
  statusBadgeClass: string;
  recipientName: string;
  deliveryDate: string;
  total: number;
  items: {
    name: string;
    variant: string;
    addon?: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  qcPhoto?: {
    url: string;
    timestamp: string;
    note: string;
  };
}

export default function AccountOrdersPage() {
  const [selectedTab, setSelectedTab] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedQcPhoto, setSelectedQcPhoto] = useState<{
    url: string;
    orderNumber: string;
    timestamp: string;
    note: string;
  } | null>(null);

  const tabs = [
    { id: "ALL", label: "Semua" },
    { id: "MENUNGGU_PEMBAYARAN", label: "Belum Bayar" },
    { id: "SEDANG_DIRANGKAI", label: "Sedang Dirangkai" },
    { id: "QUALITY_CHECK", label: "Quality Check" },
    { id: "DIKIRIM", label: "Dalam Pengiriman" },
    { id: "SELESAI", label: "Selesai" },
  ];

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await orderService.getOrders();
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        const mapped: OrderItem[] = res.data.map((o: Order) => {
          const statusMap: Record<
            Order["status"],
            { label: string; badgeClass: string }
          > = {
            MENUNGGU_PEMBAYARAN: {
              label: "Menunggu Pembayaran",
              badgeClass: "bg-slate-50 text-slate-700 border-slate-200",
            },
            SEDANG_DIRANGKAI: {
              label: "Sedang Dirangkai",
              badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
            },
            QUALITY_CHECK: {
              label: "Quality Check",
              badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
            },
            DIKIRIM: {
              label: "Dalam Pengiriman",
              badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
            },
            SELESAI: {
              label: "Selesai & Diterima",
              badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            },
          };
          const info = statusMap[o.status] || {
            label: o.status,
            badgeClass: "bg-slate-50 text-slate-700 border-slate-200",
          };

          const rawItems = (o.items || []) as unknown as Array<Record<string, unknown>>;
          const mappedItems = rawItems.map((it) => {
            const product = it.product as Record<string, unknown> | undefined;
            const variant = it.selectedVariant as Record<string, unknown> | undefined;
            const addons = Array.isArray(it.addons)
              ? (it.addons as Array<Record<string, unknown>>)
              : Array.isArray(it.selectedAddons)
              ? (it.selectedAddons as Array<Record<string, unknown>>)
              : [];

            return {
              name: String(it.name || product?.name || "Rangkaian Bunga"),
              variant: String(it.variantName || variant?.name || "Regular"),
              addon: addons.length > 0 ? addons.map((a) => String(a.name)).join(", ") : undefined,
              price: Number(it.variantPrice || variant?.price || 0),
              quantity: Number(it.quantity || 1),
              image: String(
                it.image ||
                  (Array.isArray(product?.images) ? product?.images[0] : "") ||
                  "/placeholder.jpg"
              ),
            };
          });

          return {
            id: o.id,
            orderNumber: o.orderNumber,
            date: o.createdAt,
            status: o.status as unknown as OrderItem["status"],
            statusLabel: info.label,
            statusBadgeClass: info.badgeClass,
            recipientName: o.recipient?.name || o.customerName,
            deliveryDate: o.delivery
              ? `${o.delivery.date} (${o.delivery.timeSlot})`
              : "-",
            total: o.total,
            items: mappedItems,
            qcPhoto: o.qcPhotoUrl
              ? {
                  url: o.qcPhotoUrl,
                  timestamp: o.qcPhotoTimestamp || "",
                  note: "",
                }
              : undefined,
          };
        });
        setOrders(mapped);
      }
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (selectedTab !== "ALL" && order.status !== selectedTab) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchNumber = order.orderNumber.toLowerCase().includes(query);
        const matchItem = order.items.some((it) => it.name.toLowerCase().includes(query));
        const matchRecipient = order.recipientName.toLowerCase().includes(query);
        if (!matchNumber && !matchItem && !matchRecipient) return false;
      }
      return true;
    });
  }, [selectedTab, searchQuery, orders]);

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* 1. SHOPEE STYLE STATUS TABS */}
      {/* ========================================================================= */}
      <div className="rounded-2xl sm:rounded-3xl border border-[#E8E1DC] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E8E1DC] px-4">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const isActive = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTab(tab.id)}
                  className={`py-3.5 px-3 sm:px-5 text-xs font-semibold shrink-0 transition-all border-b-2 -mb-[1px] cursor-pointer ${
                    isActive
                      ? "border-[#315C4C] text-[#315C4C]"
                      : "border-transparent text-[#766F69] hover:text-[#24211F]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Bar inside Tab card */}
        <div className="p-4 bg-[#FAF8F5]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#766F69]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pesanan berdasarkan nama produk, nomor pesanan, atau nama penerima..."
              className="w-full rounded-xl border border-[#E8E1DC] bg-white pl-10 pr-4 py-2.5 text-xs text-[#24211F] outline-none focus:border-[#315C4C] focus:ring-1 focus:ring-[#315C4C]"
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. ORDERS LIST (SHOPEE STYLE ORDER CARDS) */}
      {/* ========================================================================= */}
      <div className="space-y-5">
        {isLoading ? (
          <div className="rounded-2xl sm:rounded-3xl border border-[#E8E1DC] bg-white p-12 text-center text-xs text-[#766F69]">
            Memuat daftar pesanan...
          </div>
        ) : filteredOrders.length > 0 ? (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl sm:rounded-3xl border border-[#E8E1DC] bg-white overflow-hidden shadow-xs transition hover:shadow-sm"
            >
              {/* Order Card Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E1DC] bg-[#FAF8F5] px-5 sm:px-6 py-3.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#24211F]">Florétta Workshop</span>
                  <span className="text-[#E8E1DC]">•</span>
                  <span className="text-[#766F69]">{order.orderNumber}</span>
                  <span className="text-[#E8E1DC]">•</span>
                  <span className="text-[#766F69]">{order.date}</span>
                </div>

                <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${order.statusBadgeClass}`}>
                  {order.statusLabel}
                </span>
              </div>

              {/* Order Items */}
              <div className="p-5 sm:p-6 space-y-4">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#F7F3F0] border border-[#E8E1DC]">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-serif text-base font-semibold text-[#24211F]">
                          {item.name}
                        </h4>
                        <p className="text-xs text-[#766F69] mt-0.5">
                          Varian: <span className="text-[#24211F] font-medium">{item.variant}</span>
                        </p>
                        {item.addon && (
                          <p className="text-xs text-[#315C4C]">
                            + {item.addon}
                          </p>
                        )}
                        <p className="text-xs text-[#766F69] mt-0.5">
                          Jumlah: {item.quantity}x
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-sm font-bold text-[#24211F]">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Delivery & Recipient info snippet */}
                <div className="rounded-xl bg-[#FAF8F5] p-3 text-xs text-[#766F69] flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-[#E8E1DC]/60">
                  <div>
                    Penerima: <span className="font-semibold text-[#24211F]">{order.recipientName}</span>
                  </div>
                  <div>
                    Jadwal Kirim: <span className="font-semibold text-[#24211F]">{order.deliveryDate}</span>
                  </div>
                </div>

                {/* Total & Action Buttons Bar */}
                <div className="pt-4 border-t border-[#E8E1DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-[#766F69]">Total Pesanan:</span>
                    <span className="ml-2 font-serif text-lg font-bold text-[#315C4C]">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {String(order.status) === "MENUNGGU_PEMBAYARAN" && (
                      <Link
                        href={`/checkout/payment?orderNumber=${encodeURIComponent(order.orderNumber)}`}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#C58A32] px-4 text-xs font-semibold text-white hover:bg-[#B07A28] transition shadow-2xs"
                      >
                        <span>Bayar Sekarang</span>
                      </Link>
                    )}

                    {order.qcPhoto && (
                      <button
                        type="button"
                        onClick={() => setSelectedQcPhoto({
                          url: order.qcPhoto!.url,
                          orderNumber: order.orderNumber,
                          timestamp: order.qcPhoto!.timestamp,
                          note: order.qcPhoto!.note,
                        })}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#315C4C] bg-white px-3.5 text-xs font-semibold text-[#315C4C] hover:bg-[#F2F6EF] transition cursor-pointer"
                      >
                        <Camera className="h-4 w-4" />
                        <span>Foto QC</span>
                      </button>
                    )}

                    <Link
                      href={`/track/${encodeURIComponent(order.orderNumber)}`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E8E1DC] bg-white px-4 text-xs font-semibold text-[#24211F] hover:bg-[#FAF8F5] transition"
                    >
                      <Truck className="h-3.5 w-3.5 text-[#766F69]" />
                      <span>Lacak Pesanan</span>
                    </Link>

                    <Link
                      href="/products"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#315C4C] px-4 text-xs font-semibold text-white hover:bg-[#284C3F] transition shadow-2xs"
                    >
                      <span>Beli Lagi</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          /* Empty State */
          <div className="rounded-3xl border border-[#E8E1DC] bg-white p-12 text-center shadow-xs">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FAF8F5] border border-[#E8E1DC] text-[#766F69] mx-auto mb-3">
              <ShoppingBag className="h-8 w-8 text-[#C97878]" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#24211F]">
              Belum Ada Pesanan di Tab Ini
            </h3>
            <p className="mt-1 text-xs text-[#766F69] max-w-sm mx-auto">
              Semua rangkaian bunga dan hadiah yang Anda pesan akan tercatat rapi di halaman ini.
            </p>
            <Link
              href="/products"
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#315C4C] px-6 text-xs font-semibold text-white hover:bg-[#284C3F] transition shadow-xs"
            >
              <span>Mulai Belanja Bunga</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. QC PHOTO MODAL (Florist Verification Preview) */}
      {/* ========================================================================= */}
      {selectedQcPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8E1DC] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-[#315C4C]" />
                <h3 className="font-serif text-base font-bold text-[#24211F]">
                  Foto Asli Quality Check (QC)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedQcPhoto(null)}
                className="rounded-full p-1 text-[#766F69] hover:bg-[#FAF8F5] transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F7F3F0] border border-[#E8E1DC]">
              <Image
                src={selectedQcPhoto.url}
                alt="QC Buket Bunga"
                fill
                className="object-cover"
              />
            </div>

            <div className="mt-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#766F69]">
                <span>No. Pesanan: <b className="text-[#24211F]">{selectedQcPhoto.orderNumber}</b></span>
                <span>Waktu QC: <b className="text-[#24211F]">{selectedQcPhoto.timestamp}</b></span>
              </div>
              <p className="text-[#766F69] bg-[#FAF8F5] p-3 rounded-xl border border-[#E8E1DC]/60 leading-relaxed">
                🌿 {selectedQcPhoto.note}
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedQcPhoto(null)}
                className="rounded-full bg-[#315C4C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#284C3F] transition cursor-pointer"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
