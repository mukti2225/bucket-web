import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
  mapProductRow,
  requireAdminUser,
} from "@/lib/supabase/server";

const productSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi."),
  slug: z.string().trim().optional(),
  category: z.string().trim().min(1).default("Hand Bouquet"),
  price: z.number().int().nonnegative(),
  originalPrice: z.number().int().nonnegative().optional().nullable(),
  badge: z.string().optional().nullable(),
  shortDescription: z.string().trim().default(""),
  description: z.string().trim().default(""),
  flowerComposition: z.array(z.string()).default([]),
  images: z.array(z.string()).default([]),
  color: z.string().default("pink"),
  colorName: z.string().default("Pink"),
  occasions: z.array(z.string()).default([]),
  variants: z.array(z.record(z.string(), z.unknown())).default([]),
  addons: z.array(z.record(z.string(), z.unknown())).default([]),
  stock: z.number().int().nonnegative().default(10),
  isFreshGuarantee: z.boolean().default(true),
  sameDayDelivery: z.boolean().default(true),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export async function GET(request: NextRequest) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return jsonError(500, "DB_ERROR", error.message);

  let items = (data || []).map(mapProductRow);
  const category = request.nextUrl.searchParams.get("category");
  const occasion = request.nextUrl.searchParams.get("occasion");
  const search = request.nextUrl.searchParams.get("search");

  if (category) {
    items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (occasion) {
    items = items.filter((p) =>
      p.occasions.some((occ) => String(occ).toLowerCase() === occasion.toLowerCase())
    );
  }
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }

  return jsonSuccess(items);
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data produk tidak valid.");
  }

  const d = parsed.data;
  const slug = d.slug ? toSlug(d.slug) : `${toSlug(d.name)}-${Date.now().toString(36).slice(-4)}`;
  const defaultVariants =
    d.variants.length > 0
      ? d.variants
      : [{ id: "v1", name: "Regular", price: d.price }];

  const { data, error } = await auth.supabase
    .from("products")
    .insert({
      slug,
      name: d.name,
      category: d.category,
      price: d.price,
      original_price: d.originalPrice ?? null,
      badge: d.badge ?? null,
      short_description: d.shortDescription,
      description: d.description,
      flower_composition: d.flowerComposition,
      images: d.images,
      color: d.color,
      color_name: d.colorName,
      occasions: d.occasions,
      variants: defaultVariants,
      addons: d.addons,
      stock: d.stock,
      is_fresh_guarantee: d.isFreshGuarantee,
      same_day_delivery: d.sameDayDelivery,
    })
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(mapProductRow(data), 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID produk wajib diisi.");

  const parsed = productSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data produk tidak valid.");
  }

  const d = parsed.data;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (d.name !== undefined) updates.name = d.name;
  if (d.category !== undefined) updates.category = d.category;
  if (d.price !== undefined) updates.price = d.price;
  if (d.originalPrice !== undefined) updates.original_price = d.originalPrice;
  if (d.badge !== undefined) updates.badge = d.badge;
  if (d.shortDescription !== undefined) updates.short_description = d.shortDescription;
  if (d.description !== undefined) updates.description = d.description;
  if (d.flowerComposition !== undefined) updates.flower_composition = d.flowerComposition;
  if (d.images !== undefined) updates.images = d.images;
  if (d.color !== undefined) updates.color = d.color;
  if (d.colorName !== undefined) updates.color_name = d.colorName;
  if (d.occasions !== undefined) updates.occasions = d.occasions;
  if (d.variants !== undefined) updates.variants = d.variants;
  if (d.addons !== undefined) updates.addons = d.addons;
  if (d.stock !== undefined) updates.stock = d.stock;
  if (d.isFreshGuarantee !== undefined) updates.is_fresh_guarantee = d.isFreshGuarantee;
  if (d.sameDayDelivery !== undefined) updates.same_day_delivery = d.sameDayDelivery;

  const { data, error } = await auth.supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(mapProductRow(data));
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID produk wajib diisi.");

  const { error } = await auth.supabase.from("products").delete().eq("id", id);
  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
