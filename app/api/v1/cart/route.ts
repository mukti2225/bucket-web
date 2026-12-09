import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const addCartSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(1),
  image: z.string().default(""),
  variantName: z.string().min(1),
  variantPrice: z.number().int().nonnegative(),
  addons: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        price: z.number().int().nonnegative(),
      })
    )
    .default([]),
  quantity: z.number().int().positive().default(1),
  floristNote: z.string().optional(),
});

const updateCartSchema = z.object({
  id: z.string().uuid(),
  quantity: z.number().int().nonnegative(),
});

function mapCartRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    name: String(row.name),
    image: String(row.image || ""),
    variantName: String(row.variant_name || "Regular"),
    variantPrice: Number(row.variant_price || 0),
    addons: Array.isArray(row.addons) ? row.addons : [],
    quantity: Number(row.quantity || 1),
    floristNote: row.florist_note ? String(row.florist_note) : undefined,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("cart_items")
    .select("*")
    .eq("user_id", auth.authUser.id)
    .order("created_at", { ascending: true });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapCartRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = addCartSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data keranjang tidak valid.");
  }

  const item = parsed.data;
  const { data: existingRows } = await auth.supabase
    .from("cart_items")
    .select("*")
    .eq("user_id", auth.authUser.id)
    .eq("product_id", item.productId)
    .eq("variant_name", item.variantName);

  const match = (existingRows || []).find(
    (row) =>
      JSON.stringify(row.addons || []) === JSON.stringify(item.addons) &&
      (row.florist_note || "") === (item.floristNote || "")
  );

  if (match) {
    const { data: updated, error } = await auth.supabase
      .from("cart_items")
      .update({
        quantity: Number(match.quantity) + item.quantity,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.id)
      .eq("user_id", auth.authUser.id)
      .select("*")
      .single();

    if (error) return jsonError(500, "DB_ERROR", error.message);
    return jsonSuccess(mapCartRow(updated));
  }

  const { data: inserted, error } = await auth.supabase
    .from("cart_items")
    .insert({
      user_id: auth.authUser.id,
      product_id: item.productId,
      name: item.name,
      image: item.image,
      variant_name: item.variantName,
      variant_price: item.variantPrice,
      addons: item.addons,
      quantity: item.quantity,
      florist_note: item.floristNote || null,
    })
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapCartRow(inserted), 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = updateCartSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data keranjang tidak valid.");
  }

  if (parsed.data.quantity === 0) {
    const { error } = await auth.supabase
      .from("cart_items")
      .delete()
      .eq("id", parsed.data.id)
      .eq("user_id", auth.authUser.id);
    if (error) return jsonError(500, "DB_ERROR", error.message);
    return jsonSuccess(null);
  }

  const { data, error } = await auth.supabase
    .from("cart_items")
    .update({
      quantity: parsed.data.quantity,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("user_id", auth.authUser.id)
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapCartRow(data));
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  const query = auth.supabase
    .from("cart_items")
    .delete()
    .eq("user_id", auth.authUser.id);

  const { error } = id ? await query.eq("id", id) : await query;
  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
