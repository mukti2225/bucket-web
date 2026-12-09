"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ShoppingBag,
  Clock,
  AlertCircle,
  TrendingUp,
  ChevronRight,
  Boxes,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { AdminDashboardData, adminService } from "@/services/admin.service";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData>({
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    lowStockCount: 0,
    productsCount: 0,
    customersCount: 0,
    recentOrders: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await adminService.getDashboard();
      if (active && res.success && res.data) {
        setData(res.data);
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const metrics = [
    {
      title: "Total Pesanan",
      value: `${data.totalOrders} Pesanan`,
      change: `${data.customersCount} pelanggan terdaftar`,
      icon: ShoppingBag,
      color: "bg-[#315C4C]/10 text-[#315C4C]",
    },
    {
      title: "Total Pendapatan",
      value: formatCurrency(data.totalRevenue),
      change: `${data.productsCount} produk aktif`,
      icon: TrendingUp,
      color: "bg-[#3F7D5A]/10 text-[#3F7D5A]",
    },
    {
      title: "Pesanan Aktif",
      value: `${data.pendingOrders} Pesanan`,
      change: "Belum selesai",
      icon: Clock,
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Stok Material Menipis",
      value: `${data.lowStockCount} Item`,
      change: "Perlu restock florist",
      icon: AlertCircle,
      color: "bg-[#B84A4A]/10 text-[#B84A4A]",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
            Dashboard Operasional
          </h1>
          <p className="text-xs text-[#766F69] mt-0.5">
            Ringkasan pesanan, pendapatan, dan stok material langsung dari database.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/admin/products">
            <Button variant="outline" size="sm">
              Kelola Produk
            </Button>
          </Link>
          <Link href="/admin/orders">
            <Button variant="primary" size="sm">
              Lihat Semua Pesanan
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.title} className="p-5 border border-[#E8E1DC]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[#766F69]">{m.title}</p>
                  <p className="font-serif text-2xl font-bold text-[#24211F] mt-1">
                    {isLoading ? "..." : m.value}
                  </p>
                  <p className="text-[11px] text-[#766F69] mt-1">{m.change}</p>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${m.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border border-[#E8E1DC]">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Pesanan Terbaru</CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-[#315C4C] hover:underline inline-flex items-center gap-1"
            >
              <span>Semua</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-xs text-[#766F69] py-6 text-center">
                Memuat pesanan terbaru...
              </p>
            ) : data.recentOrders.length === 0 ? (
              <p className="text-xs text-[#766F69] py-6 text-center">
                Belum ada pesanan masuk.
              </p>
            ) : (
              <div className="divide-y divide-[#E8E1DC]">
                {data.recentOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#24211F]">
                        {ord.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#766F69]">
                        {ord.customerName}
                      </p>
                    </div>
                    <Badge variant="default">{ord.status}</Badge>
                    <p className="font-semibold text-[#24211F]">
                      {formatCurrency(ord.total)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-[#E8E1DC]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Boxes className="h-4 w-4 text-[#315C4C]" />
              <span>Akses Cepat Admin</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <Link
              href="/admin/categories"
              className="block rounded-xl border border-[#E8E1DC] p-3 hover:bg-[#FAF8F5] font-medium text-[#24211F]"
            >
              Kelola Kategori Produk →
            </Link>
            <Link
              href="/admin/products"
              className="block rounded-xl border border-[#E8E1DC] p-3 hover:bg-[#FAF8F5] font-medium text-[#24211F]"
            >
              Tambah / Edit Katalog Produk →
            </Link>
            <Link
              href="/admin/inventory"
              className="block rounded-xl border border-[#E8E1DC] p-3 hover:bg-[#FAF8F5] font-medium text-[#24211F]"
            >
              Cek &amp; Restock Inventori →
            </Link>
            <Link
              href="/admin/settings"
              className="block rounded-xl border border-[#E8E1DC] p-3 hover:bg-[#FAF8F5] font-medium text-[#24211F]"
            >
              Pengaturan Toko &amp; Banner →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
