import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAdminUser } from "@/lib/supabase/server";

const inventorySchema = z.object({
  name: z.string().trim().min(1),
  type: z.string().trim().default("Bunga Segar"),
  currentStock: z.number().int().nonnegative().default(0),
  minStock: z.number().int().nonnegative().default(10),
  unit: z.string().trim().default("Tangkai"),
});

function mapInventoryRow(row: Record<string, unknown>) {
  const currentStock = Number(row.current_stock ?? 0);
  const minStock = Number(row.min_stock ?? 0);
  return {
    id: String(row.id),
    name: String(row.name),
    type: String(row.type || "Bunga Segar"),
    currentStock,
    minStock,
    unit: String(row.unit || "Tangkai"),
    status: currentStock <= minStock ? "Menipis" : "Aman",
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("inventory_items")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapInventoryRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = inventorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data inventori tidak valid.");
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("inventory_items")
    .insert({
      name: d.name,
      type: d.type,
      current_stock: d.currentStock,
      min_stock: d.minStock,
      unit: d.unit,
    })
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(mapInventoryRow(data), 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID inventori wajib diisi.");

  const parsed = inventorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data inventori tidak valid.");
  }

  const d = parsed.data;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (d.name !== undefined) updates.name = d.name;
  if (d.type !== undefined) updates.type = d.type;
  if (d.currentStock !== undefined) updates.current_stock = d.currentStock;
  if (d.minStock !== undefined) updates.min_stock = d.minStock;
  if (d.unit !== undefined) updates.unit = d.unit;

  const { data, error } = await auth.supabase
    .from("inventory_items")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(mapInventoryRow(data));
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID inventori wajib diisi.");

  const { error } = await auth.supabase.from("inventory_items").delete().eq("id", id);
  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
