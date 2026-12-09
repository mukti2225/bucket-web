import { NextRequest } from "next/server";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { orderNumber } = await context.params;
  const { data: existing, error: fetchErr } = await auth.supabase
    .from("orders")
    .select("*")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (fetchErr) return jsonError(500, "DB_ERROR", fetchErr.message);
  if (!existing) return jsonError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");

  if (
    auth.appUser.role !== "ADMIN" &&
    String(existing.user_id || "") !== auth.authUser.id
  ) {
    return jsonError(403, "FORBIDDEN", "Anda tidak memiliki akses ke pesanan ini.");
  }

  if (existing.status !== "MENUNGGU_PEMBAYARAN") {
    return jsonSuccess({
      id: String(existing.id),
      orderNumber: String(existing.order_number),
      status: String(existing.status),
      total: Number(existing.total || 0),
    });
  }

  const { data: updated, error: updateErr } = await auth.supabase
    .from("orders")
    .update({
      status: "SEDANG_DIRANGKAI",
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updateErr) return jsonError(500, "DB_ERROR", updateErr.message);
  return jsonSuccess({
    id: String(updated.id),
    orderNumber: String(updated.order_number),
    status: String(updated.status),
    total: Number(updated.total || 0),
  });
}
