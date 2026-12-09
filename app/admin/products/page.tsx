"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Plus, Search, Edit3, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/utils/currency";
import { Product } from "@/types";
import { productService } from "@/services/product.service";
import { CategoryItem, categoryService } from "@/services/category.service";

const DEFAULT_CATEGORIES = [
  "Hand Bouquet",
  "Flower Box",
  "Standing Flower",
  "Bunga Meja",
  "Hadiah & Hampers",
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Hand Bouquet");
  const [price, setPrice] = useState("450000");
  const [stock, setStock] = useState("15");
  const [shortDescription, setShortDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(
    "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80"
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const [prodRes, catRes] = await Promise.all([
        productService.getProducts(),
        categoryService.getCategories(),
      ]);
      if (!active) return;
      if (prodRes.success && Array.isArray(prodRes.data)) {
        setProducts(prodRes.data);
      }
      if (catRes.success && Array.isArray(catRes.data)) {
        setCategories(catRes.data);
      }
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions =
    categories.length > 0 ? categories.map((c) => c.name) : DEFAULT_CATEGORIES;

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  const openAddModal = () => {
    setEditingId(null);
    setName("");
    setCategory(categoryOptions[0] || "Hand Bouquet");
    setPrice("450000");
    setStock("15");
    setShortDescription("");
    setImageUrl(
      "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80"
    );
    setIsModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingId(prod.id);
    setName(prod.name);
    setCategory(prod.category);
    setPrice(String(prod.price));
    setStock(String(prod.stock));
    setShortDescription(prod.shortDescription || "");
    setImageUrl(
      prod.images[0] ||
        "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80"
    );
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);

    const payload = {
      name: name.trim(),
      category,
      price: Number(price) || 0,
      stock: Number(stock) || 0,
      shortDescription:
        shortDescription.trim() || "Buket bunga segar pilihan dengan kualitas terbaik.",
      description:
        shortDescription.trim() || "Dirangkai dengan tangan oleh florist ahli Florétta.",
      images: imageUrl.trim() ? [imageUrl.trim()] : [],
      flowerComposition: ["Mawar Premium", "Baby Breath"],
      occasions: ["Ulang Tahun", "Anniversary"],
      isFreshGuarantee: true,
      sameDayDelivery: true,
    };

    if (editingId) {
      const res = await productService.updateProduct(editingId, payload);
      if (res.success && res.data) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? res.data : p))
        );
        setIsModalOpen(false);
      }
    } else {
      const res = await productService.createProduct(payload);
      if (res.success && res.data) {
        setProducts((prev) => [res.data, ...prev]);
        setIsModalOpen(false);
      }
    }

    setIsSaving(false);
  };

  const handleDelete = async (id: string) => {
    const res = await productService.deleteProduct(id);
    if (res.success) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
            Katalog Produk
          </h1>
          <p className="text-xs text-[#766F69] mt-0.5">
            Tambah, edit, atau hapus produk rangkaian bunga yang tampil di toko pelanggan.
          </p>
        </div>

        <Button variant="primary" size="md" className="gap-2" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          <span>Tambah Produk</span>
        </Button>
      </div>

      <Card className="p-4 border border-[#E8E1DC]">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#766F69]" />
          <input
            type="text"
            placeholder="Cari nama produk atau kategori..."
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
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5">Harga</th>
                <th className="px-5 py-3.5">Stok</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1DC]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#766F69]">
                    Memuat produk dari database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[#766F69]">
                    Belum ada produk di database. Klik &quot;Tambah Produk&quot; untuk membuat produk baru.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F3F0]/30 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-[#F7F3F0] shrink-0">
                          {p.images[0] && (
                            <Image
                              src={p.images[0]}
                              alt={p.name}
                              fill
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-[#24211F]">{p.name}</p>
                          <p className="text-[11px] text-[#766F69] line-clamp-1">
                            {p.shortDescription}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="default">{p.category}</Badge>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-semibold ${
                          p.stock <= 5 ? "text-[#B84A4A]" : "text-[#3F7D5A]"
                        }`}
                      >
                        {p.stock} pcs
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-[#766F69] hover:text-[#315C4C] transition"
                          aria-label="Edit produk"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 text-[#766F69] hover:text-[#B84A4A] transition"
                          aria-label="Hapus produk"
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
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-[#E8E1DC]">
            <div className="flex items-center justify-between border-b border-[#E8E1DC] pb-4">
              <h3 className="font-serif text-lg font-semibold text-[#24211F]">
                {editingId ? "Edit Produk" : "Tambah Produk Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#766F69] hover:text-[#24211F]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <Input
                label="Nama Produk"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Sweet Blush"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E8E1DC] bg-white px-3 text-xs text-[#24211F] outline-none focus:border-[#315C4C]"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Harga (Rp)"
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                <Input
                  label="Stok"
                  type="number"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
              <Input
                label="Deskripsi Singkat"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Buket mawar lembut untuk momen spesial..."
              />
              <Input
                label="URL Gambar Produk"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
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
                  Simpan Produk
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
