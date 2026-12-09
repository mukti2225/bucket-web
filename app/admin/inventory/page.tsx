"use client";

import { useEffect, useState } from "react";
import { Plus, RefreshCw, Trash2, Edit3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { InventoryItem, inventoryService } from "@/services/inventory.service";

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("Bunga Segar");
  const [currentStock, setCurrentStock] = useState("20");
  const [minStock, setMinStock] = useState("10");
  const [unit, setUnit] = useState("Tangkai");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await inventoryService.getInventory();
      if (active && res.success && Array.isArray(res.data)) {
        setInventory(res.data);
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setName("");
    setType("Bunga Segar");
    setCurrentStock("20");
    setMinStock("10");
    setUnit("Tangkai");
    setIsModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setName(item.name);
    setType(item.type);
    setCurrentStock(String(item.currentStock));
    setMinStock(String(item.minStock));
    setUnit(item.unit);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);

    const payload = {
      name: name.trim(),
      type,
      currentStock: Number(currentStock) || 0,
      minStock: Number(minStock) || 0,
      unit: unit.trim() || "Tangkai",
    };

    if (editingId) {
      const res = await inventoryService.updateInventoryItem(editingId, payload);
      if (res.success && res.data) {
        setInventory((prev) =>
          prev.map((i) => (i.id === editingId ? res.data : i))
        );
        setIsModalOpen(false);
      }
    } else {
      const res = await inventoryService.createInventoryItem(payload);
      if (res.success && res.data) {
        setInventory((prev) => [...prev, res.data]);
        setIsModalOpen(false);
      }
    }

    setIsSaving(false);
  };

  const handleRestock = async (item: InventoryItem) => {
    const res = await inventoryService.updateInventoryItem(item.id, {
      currentStock: item.currentStock + 20,
    });
    if (res.success && res.data) {
      setInventory((prev) =>
        prev.map((i) => (i.id === item.id ? res.data : i))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const res = await inventoryService.deleteInventoryItem(id);
    if (res.success) {
      setInventory((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const lowStockCount = inventory.filter((i) => i.status === "Menipis").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
            Inventori &amp; Stok Florist
          </h1>
          <p className="text-xs text-[#766F69] mt-0.5">
            Monitoring ketersediaan tangkai bunga segar, filler, dan bahan pembungkus buket.
          </p>
        </div>

        <Button variant="primary" size="md" className="gap-2" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          <span>Tambah Material</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border border-[#E8E1DC]">
          <p className="text-xs text-[#766F69]">Total Item Material</p>
          <p className="font-serif text-2xl font-bold text-[#24211F] mt-1">
            {inventory.length} Jenis
          </p>
        </Card>
        <Card className="p-4 border border-[#E8E1DC]">
          <p className="text-xs text-[#766F69]">Stok Kritis / Menipis</p>
          <p className="font-serif text-2xl font-bold text-[#B84A4A] mt-1">
            {lowStockCount} Jenis
          </p>
        </Card>
        <Card className="p-4 border border-[#E8E1DC]">
          <p className="text-xs text-[#766F69]">Status Sinkronisasi</p>
          <p className="font-serif text-2xl font-bold text-[#315C4C] mt-1">
            Realtime DB
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden border border-[#E8E1DC]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#24211F]">
            <thead className="border-b border-[#E8E1DC] bg-[#F7F3F0]/70 font-semibold text-[#766F69]">
              <tr>
                <th className="px-5 py-3.5">Material / Bunga</th>
                <th className="px-5 py-3.5">Tipe</th>
                <th className="px-5 py-3.5">Stok Saat Ini</th>
                <th className="px-5 py-3.5">Min. Stok</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1DC]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#766F69]">
                    Memuat inventori dari database...
                  </td>
                </tr>
              ) : inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#766F69]">
                    Belum ada data inventori. Klik &quot;Tambah Material&quot; untuk menambahkan.
                  </td>
                </tr>
              ) : (
                inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F3F0]/30 transition">
                    <td className="px-5 py-3.5 font-semibold text-[#24211F]">
                      {item.name}
                    </td>
                    <td className="px-5 py-3.5 text-[#766F69]">{item.type}</td>
                    <td className="px-5 py-3.5 font-bold">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="px-5 py-3.5 text-[#766F69]">
                      {item.minStock} {item.unit}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={item.status === "Menipis" ? "warning" : "success"}
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1 h-8"
                          onClick={() => handleRestock(item)}
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>+20</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-[#766F69] hover:text-[#315C4C]"
                          aria-label="Edit material"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-[#766F69] hover:text-[#B84A4A]"
                          aria-label="Hapus material"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E8E1DC]">
            <div className="flex items-center justify-between border-b border-[#E8E1DC] pb-4">
              <h3 className="font-serif text-lg font-semibold text-[#24211F]">
                {editingId ? "Edit Material" : "Tambah Material Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#766F69] hover:text-[#24211F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <Input
                label="Nama Material / Bunga"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Mawar Merah Semi-Holland"
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Tipe"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  placeholder="Bunga Segar"
                />
                <Input
                  label="Satuan"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Tangkai"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Stok Saat Ini"
                  type="number"
                  required
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value)}
                />
                <Input
                  label="Minimum Stok"
                  type="number"
                  required
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  Simpan Material
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
