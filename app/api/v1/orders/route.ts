import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(1),
  customerEmail: z.string().trim().optional(),
  customerPhone: z.string().trim().min(1),
  recipient: z.record(z.string(), z.unknown()),
  delivery: z.record(z.string(), z.unknown()),
  messageCard: z.record(z.string(), z.unknown()).optional(),
  items: z.array(z.record(z.string(), z.unknown())).min(1),
  subtotal: z.number().int().nonnegative(),
  deliveryFee: z.number().int().nonnegative().default(0),
  total: z.number().int().nonnegative(),
});

function mapOrderRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    createdAt: String(row.created_at),
    status: String(row.status),
    customerName: String(row.customer_name),
    customerEmail: row.customer_email ? String(row.customer_email) : undefined,
    customerPhone: String(row.customer_phone),
    recipient: row.recipient,
    delivery: row.delivery,
    messageCard: row.message_card || undefined,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal || 0),
    deliveryFee: Number(row.delivery_fee || 0),
    total: Number(row.total || 0),
    qcPhotoUrl: row.qc_photo_url ? String(row.qc_photo_url) : undefined,
    qcPhotoTimestamp: row.qc_photo_timestamp ? String(row.qc_photo_timestamp) : undefined,
    qcNote: row.qc_note ? String(row.qc_note) : undefined,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  let query = auth.supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (auth.appUser.role !== "ADMIN") {
    query = query.eq("user_id", auth.authUser.id);
  }

  const { data, error } = await query;
  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapOrderRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data pesanan tidak valid.");
  }

  const d = parsed.data;
  const now = new Date();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const randPart = String(Math.floor(10000 + Math.random() * 90000));
  const orderNumber = `FD${datePart}-${randPart}`;

  const { data, error } = await auth.supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      user_id: auth.authUser.id,
      status: "MENUNGGU_PEMBAYARAN",
      customer_name: d.customerName,
      customer_email: d.customerEmail || auth.appUser.email,
      customer_phone: d.customerPhone,
      recipient: d.recipient,
      delivery: d.delivery,
      message_card: d.messageCard || null,
      items: d.items,
      subtotal: d.subtotal,
      delivery_fee: d.deliveryFee,
      total: d.total,
    })
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapOrderRow(data), 201);
}
