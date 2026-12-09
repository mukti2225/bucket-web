"use client";

import { useEffect, useState } from "react";
import { Layers, Plus, Trash2, Edit3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CategoryItem, categoryService } from "@/services/category.service";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await categoryService.getCategories();
      if (active && res.success && Array.isArray(res.data)) {
        setCategories(res.data);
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
    setDesc("");
    setIsModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDesc(cat.description);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);

    if (editingId) {
      const res = await categoryService.updateCategory(editingId, {
        name: name.trim(),
        description: desc.trim(),
      });
      if (res.success && res.data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? { ...c, ...res.data } : c))
        );
        setIsModalOpen(false);
      }
    } else {
      const res = await categoryService.createCategory({
        name: name.trim(),
        description: desc.trim(),
      });
      if (res.success && res.data) {
        setCategories((prev) => [...prev, res.data]);
        setIsModalOpen(false);
      }
    }

    setIsSaving(false);
  };

  const handleDelete = async (id: string) => {
    const res = await categoryService.deleteCategory(id);
    if (res.success) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
            Kategori Produk
          </h1>
          <p className="text-xs text-[#766F69] mt-0.5">
            Kelola pengelompokan jenis rangkaian bunga dan koleksi gifting.
          </p>
        </div>

        <Button variant="primary" size="md" className="gap-2" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          <span>Tambah Kategori</span>
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-xs text-[#766F69]">
          Memuat kategori dari database...
        </Card>
      ) : categories.length === 0 ? (
        <Card className="p-10 text-center space-y-2 border border-[#E8E1DC]">
          <p className="font-serif text-base font-semibold text-[#24211F]">
            Belum ada kategori
          </p>
          <p className="text-xs text-[#766F69]">
            Tambahkan kategori pertama agar produk dapat dikelompokkan.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <Card
              key={cat.id}
              className="p-5 border border-[#E8E1DC] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2F6EF] text-[#315C4C]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#24211F]">
                      {cat.name}
                    </h3>
                    <span className="text-[11px] font-medium text-[#3F7D5A]">
                      {cat.count} Produk
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="p-1.5 text-[#766F69] hover:text-[#315C4C] transition"
                    aria-label="Edit kategori"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    className="p-1.5 text-[#766F69] hover:text-[#B84A4A] transition"
                    aria-label="Hapus kategori"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs text-[#766F69] leading-relaxed">
                {cat.description || "Belum ada deskripsi kategori."}
              </p>
            </Card>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E8E1DC]">
            <div className="flex items-center justify-between border-b border-[#E8E1DC] pb-4">
              <h3 className="font-serif text-lg font-semibold text-[#24211F]">
                {editingId ? "Edit Kategori" : "Tambah Kategori Baru"}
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
                label="Nama Kategori"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Dried Flowers"
              />
              <Input
                label="Deskripsi"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Deskripsi singkat kategori..."
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  Simpan Kategori
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
