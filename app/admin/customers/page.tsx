"use client";

import { useEffect, useState } from "react";
import { Search, Phone, Mail } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/utils/currency";
import { AdminCustomer, adminService } from "@/services/admin.service";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await adminService.getCustomers();
      if (active && res.success && Array.isArray(res.data)) {
        setCustomers(res.data);
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
          Data Pelanggan
        </h1>
        <p className="text-xs text-[#766F69] mt-0.5">
          Daftar akun pembeli terdaftar, riwayat total belanja, dan aktivitas pemesanan terakhir.
        </p>
      </div>

      <Card className="p-4 border border-[#E8E1DC]">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#766F69]" />
          <input
            type="text"
            placeholder="Cari nama, email, atau no HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E8E1DC] bg-white pl-9 pr-3 text-xs text-[#24211F] outline-none focus:border-[#315C4C]"
          />
        </div>
      </Card>

      <Card className="overflow-hidden border border-[#E8E1DC]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#24211F]">
            <thead className="border-b border-[#E8E1DC] bg-[#F7F3F0]/70 font-semibold text-[#766F69]">
              <tr>
                <th className="px-5 py-3.5">Pelanggan</th>
                <th className="px-5 py-3.5">Kontak</th>
                <th className="px-5 py-3.5">Total Pesanan</th>
                <th className="px-5 py-3.5">Total Transaksi</th>
                <th className="px-5 py-3.5">Pesanan Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1DC]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#766F69]">
                    Memuat data pelanggan dari database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#766F69]">
                    Belum ada pelanggan terdaftar.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F3F0]/30 transition">
                    <td className="px-5 py-3.5 font-semibold text-[#24211F]">
                      {c.name}
                    </td>
                    <td className="px-5 py-3.5 text-[#766F69] space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3" />
                        <span>{c.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3 w-3" />
                        <span>{c.phone || "-"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-medium">
                      {c.ordersCount} Pesanan
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#315C4C]">
                      {formatCurrency(c.totalSpend)}
                    </td>
                    <td className="px-5 py-3.5 text-[#766F69]">
                      {c.lastOrder
                        ? new Date(c.lastOrder).toLocaleDateString("id-ID")
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
