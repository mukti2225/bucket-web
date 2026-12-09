import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("favorites")
    .select("product_id")
    .eq("user_id", auth.authUser.id)
    .order("created_at", { ascending: true });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map((row) => String(row.product_id)));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "ID produk tidak valid.");
  }

  const { productId } = parsed.data;
  const { data: existing } = await auth.supabase
    .from("favorites")
    .select("id")
    .eq("user_id", auth.authUser.id)
    .eq("product_id", productId)
    .maybeSingle();

  if (existing) {
    const { error } = await auth.supabase
      .from("favorites")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", auth.authUser.id);
    if (error) return jsonError(500, "DB_ERROR", error.message);
    return jsonSuccess({ productId, favorited: false });
  }

  const { error } = await auth.supabase.from("favorites").insert({
    user_id: auth.authUser.id,
    product_id: productId,
  });
  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess({ productId, favorited: true }, 201);
}
