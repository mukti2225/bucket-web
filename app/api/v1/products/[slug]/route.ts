import { NextRequest } from "next/server";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
  mapProductRow,
} from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  if (!data) return jsonError(404, "NOT_FOUND", "Produk tidak ditemukan.");

  return jsonSuccess(mapProductRow(data));
}
