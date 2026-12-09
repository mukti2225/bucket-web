import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const addressSchema = z.object({
  label: z.string().trim().min(1),
  recipientName: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  addressLine: z.string().trim().min(1),
  city: z.string().trim().min(1),
  postalCode: z.string().trim().default(""),
  isDefault: z.boolean().default(false),
  notes: z.string().trim().optional(),
});

function mapAddressRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    label: String(row.label),
    recipientName: String(row.recipient_name),
    phone: String(row.phone),
    addressLine: String(row.address_line),
    city: String(row.city),
    postalCode: String(row.postal_code || ""),
    isDefault: Boolean(row.is_default),
    notes: row.notes ? String(row.notes) : undefined,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("addresses")
    .select("*")
    .eq("user_id", auth.authUser.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapAddressRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data alamat tidak valid.");
  }

  const d = parsed.data;
  if (d.isDefault) {
    await auth.supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", auth.authUser.id);
  }

  const { data, error } = await auth.supabase
    .from("addresses")
    .insert({
      user_id: auth.authUser.id,
      label: d.label,
      recipient_name: d.recipientName,
      phone: d.phone,
      address_line: d.addressLine,
      city: d.city,
      postal_code: d.postalCode,
      is_default: d.isDefault,
      notes: d.notes || null,
    })
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapAddressRow(data), 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return jsonError(400, "VALIDATION_ERROR", "ID alamat wajib diisi.");
  }

  const parsed = addressSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data alamat tidak valid.");
  }

  const d = parsed.data;
  if (d.isDefault) {
    await auth.supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", auth.authUser.id);
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (d.label !== undefined) updates.label = d.label;
  if (d.recipientName !== undefined) updates.recipient_name = d.recipientName;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.addressLine !== undefined) updates.address_line = d.addressLine;
  if (d.city !== undefined) updates.city = d.city;
  if (d.postalCode !== undefined) updates.postal_code = d.postalCode;
  if (d.isDefault !== undefined) updates.is_default = d.isDefault;
  if (d.notes !== undefined) updates.notes = d.notes || null;

  const { data, error } = await auth.supabase
    .from("addresses")
    .update(updates)
    .eq("id", id)
    .eq("user_id", auth.authUser.id)
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapAddressRow(data));
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return jsonError(400, "VALIDATION_ERROR", "ID alamat wajib diisi.");
  }

  const { error } = await auth.supabase
    .from("addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.authUser.id);

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
