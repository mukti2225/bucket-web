"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Sparkles,
  Trash2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  ShoppingBag,
  ArrowRight,
  Plus,
  Layers,
  Info,
} from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { FlowerKind, FlowerSvg } from "@/components/bouquet/FlowerSvg";
import { formatCurrency } from "@/utils/currency";
import { useCart } from "@/context/CartContext";

interface CatalogFlower {
  kind: FlowerKind;
  name: string;
  price: number;
  category: "Bunga Utama" | "Filler";
}

interface PlacedFlower {
  id: string;
  kind: FlowerKind;
  name: string;
  price: number;
  x: number; // percentage 15..85
  y: number; // percentage 12..62
  rotation: number; // degrees
  scale: number; // 0.75..1.35
}

const FLOWER_CATALOG: CatalogFlower[] = [
  { kind: "rose-red", name: "Mawar Merah", price: 35000, category: "Bunga Utama" },
  { kind: "rose-pink", name: "Mawar Soft Pink", price: 35000, category: "Bunga Utama" },
  { kind: "tulip", name: "Tulip Cream", price: 45000, category: "Bunga Utama" },
  { kind: "sunflower", name: "Sunflower", price: 40000, category: "Bunga Utama" },
  { kind: "lily", name: "Lily Putih", price: 55000, category: "Bunga Utama" },
  { kind: "lavender", name: "Lavender", price: 30000, category: "Filler" },
  { kind: "babys-breath", name: "Baby's Breath", price: 25000, category: "Filler" },
  { kind: "eucalyptus", name: "Eucalyptus", price: 25000, category: "Filler" },
];

const WRAPPING_OPTIONS = [
  { id: "cream", name: "Matte Cream", back: "#EAE0D2", front: "#F7EFE4", border: "#D6C8B6" },
  { id: "blush", name: "Blush Pink", back: "#E8C5C0", front: "#F4DDD8", border: "#D4ACA5" },
  { id: "sage", name: "Sage Green", back: "#B8C7B0", front: "#D5E1CE", border: "#9FB296" },
  { id: "kraft", name: "Kraft Classic", back: "#C5A37B", front: "#D9BC96", border: "#B28E66" },
  { id: "noir", name: "Charcoal Noir", back: "#2A2725", front: "#3E3A37", border: "#1E1C1A" },
];

const RIBBON_OPTIONS = [
  { id: "forest", name: "Forest Green", color: "#315C4C" },
  { id: "rose", name: "Dusty Rose", color: "#C97878" },
  { id: "gold", name: "Champagne Gold", color: "#C59B4F" },
  { id: "ivory", name: "Ivory Satin", color: "#EFE9DF" },
];

const BASE_CRAFTING_FEE = 75000;

const PRESET_TEMPLATES: {
  id: string;
  label: string;
  wrappingId: string;
  ribbonId: string;
  items: Omit<PlacedFlower, "id">[];
}[] = [
  {
    id: "korean-pastel",
    label: "Korean Pastel",
    wrappingId: "blush",
    ribbonId: "ivory",
    items: [
      { kind: "eucalyptus", name: "Eucalyptus", price: 25000, x: 32, y: 24, rotation: -22, scale: 1.05 },
      { kind: "eucalyptus", name: "Eucalyptus", price: 25000, x: 68, y: 24, rotation: 22, scale: 1.05 },
      { kind: "babys-breath", name: "Baby's Breath", price: 25000, x: 50, y: 20, rotation: 0, scale: 1.1 },
      { kind: "rose-pink", name: "Mawar Soft Pink", price: 35000, x: 40, y: 34, rotation: -12, scale: 1.05 },
      { kind: "tulip", name: "Tulip Cream", price: 45000, x: 54, y: 29, rotation: 8, scale: 1.1 },
      { kind: "rose-pink", name: "Mawar Soft Pink", price: 35000, x: 60, y: 40, rotation: 15, scale: 1 },
    ],
  },
  {
    id: "red-romance",
    label: "Red Romance",
    wrappingId: "noir",
    ribbonId: "gold",
    items: [
      { kind: "babys-breath", name: "Baby's Breath", price: 25000, x: 35, y: 23, rotation: -15, scale: 1 },
      { kind: "babys-breath", name: "Baby's Breath", price: 25000, x: 65, y: 23, rotation: 15, scale: 1 },
      { kind: "rose-red", name: "Mawar Merah", price: 35000, x: 50, y: 26, rotation: 0, scale: 1.15 },
      { kind: "rose-red", name: "Mawar Merah", price: 35000, x: 38, y: 38, rotation: -14, scale: 1.05 },
      { kind: "rose-red", name: "Mawar Merah", price: 35000, x: 62, y: 38, rotation: 14, scale: 1.05 },
      { kind: "rose-red", name: "Mawar Merah", price: 35000, x: 50, y: 44, rotation: 4, scale: 1.05 },
    ],
  },
  {
    id: "sunny-day",
    label: "Sunny Graduation",
    wrappingId: "kraft",
    ribbonId: "forest",
    items: [
      { kind: "eucalyptus", name: "Eucalyptus", price: 25000, x: 32, y: 24, rotation: -20, scale: 1.05 },
      { kind: "lavender", name: "Lavender", price: 30000, x: 68, y: 24, rotation: 20, scale: 1 },
      { kind: "sunflower", name: "Sunflower", price: 40000, x: 46, y: 28, rotation: -6, scale: 1.2 },
      { kind: "sunflower", name: "Sunflower", price: 40000, x: 60, y: 37, rotation: 12, scale: 1.05 },
      { kind: "babys-breath", name: "Baby's Breath", price: 25000, x: 38, y: 40, rotation: -10, scale: 1 },
    ],
  },
];

function createFlowerId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function CustomBouquetBuilderPage() {
  const router = useRouter();
  const { addItem } = useCart();
  const canvasRef = useRef<HTMLDivElement>(null);

  const [placedFlowers, setPlacedFlowers] = useState<PlacedFlower[]>(() =>
    PRESET_TEMPLATES[0].items.map((item, idx) => ({
      ...item,
      id: `init-${idx}`,
    }))
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrappingId, setWrappingId] = useState<string>(PRESET_TEMPLATES[0].wrappingId);
  const [ribbonId, setRibbonId] = useState<string>(PRESET_TEMPLATES[0].ribbonId);
  const [specialNote, setSpecialNote] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [draggingPlacedId, setDraggingPlacedId] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);

  const activeWrapping =
    WRAPPING_OPTIONS.find((w) => w.id === wrappingId) || WRAPPING_OPTIONS[0];
  const activeRibbon =
    RIBBON_OPTIONS.find((r) => r.id === ribbonId) || RIBBON_OPTIONS[0];
  const selectedFlower = placedFlowers.find((f) => f.id === selectedId) || null;

  const flowersTotal = placedFlowers.reduce((sum, f) => sum + f.price, 0);
  const totalPrice =
    placedFlowers.length > 0 ? BASE_CRAFTING_FEE + flowersTotal : 0;

  const clampPosition = (x: number, y: number) => ({
    x: Math.max(16, Math.min(84, x)),
    y: Math.max(12, Math.min(58, y)),
  });

  const addFlowerAt = (flower: CatalogFlower, x?: number, y?: number) => {
    setStudioError(null);
    const count = placedFlowers.length;
    const defaultPos = clampPosition(
      x ?? 36 + ((count * 13) % 30),
      y ?? 22 + ((count * 9) % 24)
    );
    const newItem: PlacedFlower = {
      id: createFlowerId(flower.kind),
      kind: flower.kind,
      name: flower.name,
      price: flower.price,
      x: defaultPos.x,
      y: defaultPos.y,
      rotation: ((count % 5) - 2) * 8,
      scale: 1,
    };
    setPlacedFlowers((prev) => [...prev, newItem]);
    setSelectedId(newItem.id);
  };

  const handlePaletteDragStart = (
    e: React.DragEvent<HTMLButtonElement>,
    flower: CatalogFlower
  ) => {
    e.dataTransfer.setData("application/x-floretta-flower", JSON.stringify(flower));
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!isDragOver) setIsDragOver(true);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const raw = e.dataTransfer.getData("application/x-floretta-flower");
    if (!raw || !canvasRef.current) return;

    try {
      const flower = JSON.parse(raw) as CatalogFlower;
      const rect = canvasRef.current.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      addFlowerAt(flower, xPct, yPct);
    } catch {
      // Ignore invalid drag payload
    }
  };

  const handlePlacedPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    id: string
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedId(id);
    setDraggingPlacedId(id);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingPlacedId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const clamped = clampPosition(xPct, yPct);

    setPlacedFlowers((prev) =>
      prev.map((item) =>
        item.id === draggingPlacedId
          ? { ...item, x: clamped.x, y: clamped.y }
          : item
      )
    );
  };

  const handleCanvasPointerUp = () => {
    if (draggingPlacedId) {
      setDraggingPlacedId(null);
    }
  };

  const updateSelected = (updater: (item: PlacedFlower) => PlacedFlower) => {
    if (!selectedId) return;
    setPlacedFlowers((prev) =>
      prev.map((item) => (item.id === selectedId ? updater(item) : item))
    );
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setPlacedFlowers((prev) => prev.filter((item) => item.id !== selectedId));
    setSelectedId(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESET_TEMPLATES.find((p) => p.id === presetId);
    if (!preset) return;
    setStudioError(null);
    setWrappingId(preset.wrappingId);
    setRibbonId(preset.ribbonId);
    setPlacedFlowers(
      preset.items.map((item, idx) => ({
        ...item,
        id: createFlowerId(`preset-${idx}`),
      }))
    );
    setSelectedId(null);
  };

  const compositionSummary = Object.entries(
    placedFlowers.reduce<Record<string, { count: number; price: number }>>(
      (acc, item) => {
        if (!acc[item.name]) {
          acc[item.name] = { count: 0, price: item.price };
        }
        acc[item.name].count += 1;
        return acc;
      },
      {}
    )
  );

  const handleCheckout = (goDirectCheckout: boolean) => {
    if (placedFlowers.length === 0) {
      setStudioError("Tambahkan minimal 1 bunga ke mockup buket terlebih dahulu.");
      return;
    }

    const compText = compositionSummary
      .map(([name, info]) => `${info.count}x ${name}`)
      .join(", ");

    const added = addItem(
      {
        productId: "custom-bouquet-studio",
        name: `Custom Bouquet (${placedFlowers.length} Tangkai)`,
        image:
          "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80",
        variantName: `${activeWrapping.name} • Pita ${activeRibbon.name}`,
        variantPrice: totalPrice,
        addons: [],
        quantity: 1,
        floristNote: `Komposisi: ${compText}${
          specialNote.trim() ? ` | Catatan: ${specialNote.trim()}` : ""
        }`,
      },
      { openDrawer: !goDirectCheckout }
    );

    if (added && goDirectCheckout) {
      router.push("/checkout");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDFC]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F4DDD8]/60 px-3.5 py-1 text-xs font-semibold text-[#C97878] mb-2">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Interactive Drag &amp; Drop Bouquet Studio</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#24211F]">
                Rancang Buket Impianmu
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#766F69]">
                Tarik (drag &amp; drop) bunga ke kanvas buket, geser posisinya, pilih wrapping &amp; pita, lalu lihat preview langsung.
              </p>
            </div>

            {/* Preset Templates */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#766F69]">Preset:</span>
              {PRESET_TEMPLATES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-full border border-[#E8E1DC] bg-white px-3 py-1.5 text-xs font-medium text-[#24211F] hover:border-[#315C4C] hover:text-[#315C4C] transition cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPlacedFlowers([]);
                  setSelectedId(null);
                }}
                className="rounded-full border border-[#E8E1DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#B84A4A] hover:bg-[#B84A4A]/10 transition cursor-pointer"
              >
                Kosongkan
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: LIVE PREVIEW MOCKUP CANVAS (5 cols) */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              <div
                ref={canvasRef}
                onDragOver={handleCanvasDragOver}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleCanvasDrop}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onClick={() => setSelectedId(null)}
                className={`relative aspect-[4/5] w-full overflow-hidden rounded-3xl border-2 transition-colors select-none touch-none ${
                  isDragOver
                    ? "border-dashed border-[#315C4C] bg-[#F2F6EF]"
                    : "border-[#E8E1DC] bg-gradient-to-b from-[#FAF8F5] via-[#FFFDFC] to-[#F7EFE4]/60"
                }`}
              >
                {/* Drop Hint */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#315C4C] border border-[#E8E1DC] shadow-2xs">
                    Live Mockup ({placedFlowers.length} item)
                  </span>
                  <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] text-[#766F69] border border-[#E8E1DC]">
                    Drag bunga untuk geser
                  </span>
                </div>

                {/* LAYER 1: BACK WRAPPING CONE */}
                <svg
                  viewBox="0 0 400 500"
                  className="absolute inset-0 h-full w-full pointer-events-none"
                >
                  {/* Back paper wings */}
                  <path
                    d="M85 160 L200 115 L315 160 L248 395 L152 395 Z"
                    fill={activeWrapping.back}
                    stroke={activeWrapping.border}
                    strokeWidth="2"
                  />
                  {/* Subtle inner fold */}
                  <path
                    d="M110 175 L200 140 L290 175 L240 390 L160 390 Z"
                    fill={activeWrapping.front}
                    opacity="0.65"
                  />
                </svg>

                {/* LAYER 2: PLACED DRAGGABLE FLOWERS */}
                {placedFlowers.length === 0 && (
                  <div className="absolute inset-x-8 top-28 flex flex-col items-center text-center pointer-events-none">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 border border-[#E8E1DC] text-[#315C4C] mb-2">
                      <Layers className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-[#24211F]">
                      Tarik bunga ke sini
                    </p>
                    <p className="text-[11px] text-[#766F69] mt-0.5">
                      atau klik bunga di palet sebelah kanan
                    </p>
                  </div>
                )}

                {placedFlowers.map((item) => {
                  const isSelected = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onPointerDown={(e) => handlePlacedPointerDown(e, item.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(item.id);
                      }}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
                      }}
                      className={`absolute z-20 cursor-grab active:cursor-grabbing rounded-full p-1 transition-shadow ${
                        isSelected
                          ? "ring-2 ring-[#315C4C] bg-white/30 shadow-md z-30"
                          : "hover:ring-1 hover:ring-[#315C4C]/50"
                      }`}
                      aria-label={item.name}
                    >
                      <FlowerSvg kind={item.kind} className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-sm" />
                    </button>
                  );
                })}

                {/* LAYER 3: FRONT WRAPPING FOLD & SATIN RIBBON */}
                <svg
                  viewBox="0 0 400 500"
                  className="absolute inset-0 h-full w-full pointer-events-none z-25"
                >
                  {/* Left & Right front wrapping folds */}
                  <path
                    d="M95 225 L200 305 L245 415 L155 415 Z"
                    fill={activeWrapping.front}
                    stroke={activeWrapping.border}
                    strokeWidth="2"
                  />
                  <path
                    d="M305 225 L200 305 L155 415 L245 415 Z"
                    fill={activeWrapping.front}
                    stroke={activeWrapping.border}
                    strokeWidth="2"
                    opacity="0.95"
                  />
                  {/* Bottom handle */}
                  <path
                    d="M158 395 L242 395 L228 470 C225 478 175 478 172 470 Z"
                    fill={activeWrapping.back}
                    stroke={activeWrapping.border}
                    strokeWidth="2"
                  />
                  {/* Satin Ribbon Band & Bow */}
                  <rect
                    x="152"
                    y="386"
                    width="96"
                    height="16"
                    rx="4"
                    fill={activeRibbon.color}
                  />
                  <path
                    d="M200 394 C172 372 152 384 164 404 C174 414 192 402 200 394 Z"
                    fill={activeRibbon.color}
                    stroke="#00000018"
                    strokeWidth="1"
                  />
                  <path
                    d="M200 394 C228 372 248 384 236 404 C226 414 208 402 200 394 Z"
                    fill={activeRibbon.color}
                    stroke="#00000018"
                    strokeWidth="1"
                  />
                  <path
                    d="M196 398 L178 446 L190 442 L200 404 L210 442 L222 446 L204 398 Z"
                    fill={activeRibbon.color}
                  />
                  <circle cx="200" cy="394" r="7" fill={activeRibbon.color} stroke="#00000022" />
                </svg>
              </div>

              {/* Selected Flower Toolbar */}
              {selectedFlower && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E8E1DC] bg-white p-3 shadow-xs">
                  <span className="text-xs font-semibold text-[#24211F] pl-1">
                    {selectedFlower.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected((f) => ({ ...f, rotation: f.rotation - 15 }))
                      }
                      className="rounded-lg border border-[#E8E1DC] p-1.5 text-[#24211F] hover:bg-[#FAF8F5] cursor-pointer"
                      title="Putar Kiri"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected((f) => ({ ...f, rotation: f.rotation + 15 }))
                      }
                      className="rounded-lg border border-[#E8E1DC] p-1.5 text-[#24211F] hover:bg-[#FAF8F5] cursor-pointer"
                      title="Putar Kanan"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected((f) => ({
                          ...f,
                          scale: Math.max(0.75, Number((f.scale - 0.1).toFixed(2))),
                        }))
                      }
                      className="rounded-lg border border-[#E8E1DC] p-1.5 text-[#24211F] hover:bg-[#FAF8F5] cursor-pointer"
                      title="Perkecil"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected((f) => ({
                          ...f,
                          scale: Math.min(1.35, Number((f.scale + 0.1).toFixed(2))),
                        }))
                      }
                      className="rounded-lg border border-[#E8E1DC] p-1.5 text-[#24211F] hover:bg-[#FAF8F5] cursor-pointer"
                      title="Perbesar"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={removeSelected}
                      className="rounded-lg border border-[#B84A4A]/30 bg-[#B84A4A]/10 p-1.5 text-[#B84A4A] hover:bg-[#B84A4A]/20 cursor-pointer"
                      title="Hapus Bunga"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* AGENTS.md §15 Availability Disclaimer */}
              <div className="flex items-start gap-2 rounded-2xl bg-[#F7EFE4] border border-[#E8E1DC] p-3 text-[11px] text-[#766F69] leading-relaxed">
                <Info className="h-4 w-4 text-[#315C4C] shrink-0 mt-0.5" />
                <span>
                  Preview mockup ini adalah ilustrasi penataan buket. Bunga segar dapat mengalami substitusi warna/jenis setara sesuai ketersediaan stok harian.
                </span>
              </div>
            </div>

            {/* RIGHT: PALETTE & CONTROLS (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* 1. Flower & Filler Palette */}
              <div className="rounded-3xl border border-[#E8E1DC] bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#24211F]">
                      1. Pilih &amp; Tarik Bunga ke Buket
                    </h2>
                    <p className="text-xs text-[#766F69]">
                      Drag ke kanvas sebelah kiri atau klik kartu untuk menambahkan tangkai.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {FLOWER_CATALOG.map((flower) => (
                    <button
                      key={flower.kind}
                      type="button"
                      draggable
                      onDragStart={(e) => handlePaletteDragStart(e, flower)}
                      onClick={() => addFlowerAt(flower)}
                      className="group flex flex-col items-center rounded-2xl border border-[#E8E1DC] bg-[#FAF8F5]/60 p-3 text-center hover:border-[#315C4C] hover:bg-[#F2F6EF]/50 transition cursor-grab active:cursor-grabbing"
                    >
                      <FlowerSvg
                        kind={flower.kind}
                        className="w-12 h-12 transition-transform group-hover:scale-110"
                      />
                      <span className="mt-2 text-xs font-semibold text-[#24211F]">
                        {flower.name}
                      </span>
                      <span className="text-[11px] text-[#315C4C] font-medium">
                        {formatCurrency(flower.price)}
                      </span>
                      <span className="mt-1 inline-flex items-center gap-0.5 text-[10px] text-[#766F69]">
                        <Plus className="h-3 w-3" /> Tambah
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Wrapping & Ribbon */}
              <div className="rounded-3xl border border-[#E8E1DC] bg-white p-6 shadow-xs space-y-5">
                <h2 className="font-serif text-xl font-semibold text-[#24211F]">
                  2. Warna Wrapping &amp; Pita
                </h2>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#24211F]">Kertas Wrapping</p>
                  <div className="flex flex-wrap gap-2.5">
                    {WRAPPING_OPTIONS.map((wrap) => (
                      <button
                        key={wrap.id}
                        type="button"
                        onClick={() => setWrappingId(wrap.id)}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                          wrappingId === wrap.id
                            ? "border-[#315C4C] bg-[#F2F6EF] text-[#315C4C] font-semibold"
                            : "border-[#E8E1DC] bg-white text-[#24211F] hover:bg-[#FAF8F5]"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: wrap.front }}
                        />
                        <span>{wrap.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#24211F]">Pita Satin</p>
                  <div className="flex flex-wrap gap-2.5">
                    {RIBBON_OPTIONS.map((rib) => (
                      <button
                        key={rib.id}
                        type="button"
                        onClick={() => setRibbonId(rib.id)}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                          ribbonId === rib.id
                            ? "border-[#315C4C] bg-[#F2F6EF] text-[#315C4C] font-semibold"
                            : "border-[#E8E1DC] bg-white text-[#24211F] hover:bg-[#FAF8F5]"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: rib.color }}
                        />
                        <span>{rib.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Notes & Checkout Summary */}
              <div className="rounded-3xl border border-[#E8E1DC] bg-white p-6 shadow-xs space-y-4">
                <h2 className="font-serif text-xl font-semibold text-[#24211F]">
                  3. Catatan &amp; Ringkasan Buket
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-[#24211F] mb-1.5">
                    Catatan Khusus untuk Florist (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={specialNote}
                    onChange={(e) => setSpecialNote(e.target.value)}
                    placeholder="Contoh: Susun mawar lebih tinggi di tengah, wrapping dibuat agak mengembang..."
                    className="w-full rounded-xl border border-[#E8E1DC] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#24211F] outline-none focus:border-[#315C4C] focus:bg-white"
                  />
                </div>

                <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8E1DC] p-4 space-y-2 text-xs">
                  {compositionSummary.length === 0 ? (
                    <p className="text-[#766F69] text-center py-2">
                      Belum ada bunga dipilih.
                    </p>
                  ) : (
                    <>
                      {compositionSummary.map(([name, info]) => (
                        <div key={name} className="flex justify-between text-[#766F69]">
                          <span>
                            {info.count}× {name}
                          </span>
                          <span className="font-medium text-[#24211F]">
                            {formatCurrency(info.count * info.price)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between text-[#766F69]">
                        <span>Jasa Rangkai, Wrapping &amp; Pita</span>
                        <span className="font-medium text-[#24211F]">
                          {formatCurrency(BASE_CRAFTING_FEE)}
                        </span>
                      </div>
                      <div className="border-t border-[#E8E1DC] pt-2.5 flex justify-between text-sm font-bold text-[#315C4C]">
                        <span>Estimasi Total Buket</span>
                        <span>{formatCurrency(totalPrice)}</span>
                      </div>
                    </>
                  )}
                </div>

                {studioError && (
                  <div className="rounded-xl border border-[#B84A4A]/20 bg-[#B84A4A]/10 p-3 text-xs text-[#B84A4A]">
                    {studioError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="flex-1 gap-2"
                    onClick={() => handleCheckout(false)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Tambah ke Keranjang</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="flex-1 gap-2"
                    onClick={() => handleCheckout(true)}
                  >
                    <span>Beli Langsung</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
