import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const recipientSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  relationship: z.string().trim().default(""),
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
  postalCode: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

function mapRecipientRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    phone: String(row.phone),
    relationship: String(row.relationship || ""),
    address: String(row.address),
    city: String(row.city),
    postalCode: row.postal_code ? String(row.postal_code) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    importantDates: [],
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("recipients")
    .select("*")
    .eq("user_id", auth.authUser.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapRecipientRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = recipientSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data penerima tidak valid.");
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("recipients")
    .insert({
      user_id: auth.authUser.id,
      name: d.name,
      phone: d.phone,
      relationship: d.relationship,
      address: d.address,
      city: d.city,
      postal_code: d.postalCode || null,
      notes: d.notes || null,
    })
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapRecipientRow(data), 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) {
    return jsonError(400, "VALIDATION_ERROR", "ID penerima wajib diisi.");
  }

  const parsed = recipientSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data penerima tidak valid.");
  }

  const d = parsed.data;
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (d.name !== undefined) updates.name = d.name;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.relationship !== undefined) updates.relationship = d.relationship;
  if (d.address !== undefined) updates.address = d.address;
  if (d.city !== undefined) updates.city = d.city;
  if (d.postalCode !== undefined) updates.postal_code = d.postalCode || null;
  if (d.notes !== undefined) updates.notes = d.notes || null;

  const { data, error } = await auth.supabase
    .from("recipients")
    .update(updates)
    .eq("id", id)
    .eq("user_id", auth.authUser.id)
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapRecipientRow(data));
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return jsonError(400, "VALIDATION_ERROR", "ID penerima wajib diisi.");
  }

  const { error } = await auth.supabase
    .from("recipients")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.authUser.id);

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
