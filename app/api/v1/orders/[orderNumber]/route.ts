import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const updateStatusSchema = z.object({
  status: z.enum([
    "MENUNGGU_PEMBAYARAN",
    "SEDANG_DIRANGKAI",
    "QUALITY_CHECK",
    "DIKIRIM",
    "SELESAI",
  ]),
  qcPhotoUrl: z.string().optional(),
  qcPhotoTimestamp: z.string().optional(),
  qcNote: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { orderNumber } = await context.params;
  const { data, error } = await auth.supabase
    .from("orders")
    .select("*")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  if (!data) return jsonError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");

  return jsonSuccess({
    id: String(data.id),
    orderNumber: String(data.order_number),
    createdAt: String(data.created_at),
    status: String(data.status),
    customerName: String(data.customer_name),
    customerEmail: data.customer_email ? String(data.customer_email) : undefined,
    customerPhone: String(data.customer_phone),
    recipient: data.recipient,
    delivery: data.delivery,
    messageCard: data.message_card || undefined,
    items: Array.isArray(data.items) ? data.items : [],
    subtotal: Number(data.subtotal || 0),
    deliveryFee: Number(data.delivery_fee || 0),
    total: Number(data.total || 0),
    qcPhotoUrl: data.qc_photo_url ? String(data.qc_photo_url) : undefined,
    qcPhotoTimestamp: data.qc_photo_timestamp ? String(data.qc_photo_timestamp) : undefined,
    qcNote: auth.appUser.role === "ADMIN" && data.qc_note ? String(data.qc_note) : undefined,
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  if (auth.appUser.role !== "ADMIN") {
    return jsonError(403, "FORBIDDEN", "Hanya admin yang dapat mengubah status pesanan.");
  }

  const { orderNumber } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data status pesanan tidak valid.");
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("orders")
    .update({
      status: d.status,
      ...(d.qcPhotoUrl ? { qc_photo_url: d.qcPhotoUrl } : {}),
      ...(d.qcPhotoTimestamp ? { qc_photo_timestamp: d.qcPhotoTimestamp } : {}),
      ...(d.qcNote ? { qc_note: d.qcNote } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("order_number", orderNumber)
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(data);
}
