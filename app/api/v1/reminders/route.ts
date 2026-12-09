import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonSuccess, requireAuthUser } from "@/lib/supabase/server";

const reminderSchema = z.object({
  title: z.string().trim().min(1),
  date: z.string().trim().min(1),
  occasion: z.string().trim().default(""),
  recipientName: z.string().trim().default(""),
  recipientId: z.string().uuid().optional(),
  relationship: z.string().trim().optional(),
});

function mapReminderRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    date: String(row.date),
    occasion: String(row.occasion || ""),
    recipientName: String(row.recipient_name || ""),
    recipientId: row.recipient_id ? String(row.recipient_id) : undefined,
    relationship: row.relationship ? String(row.relationship) : undefined,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("important_dates")
    .select("*")
    .eq("user_id", auth.authUser.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess((data || []).map(mapReminderRow));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = reminderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data pengingat tidak valid.");
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("important_dates")
    .insert({
      user_id: auth.authUser.id,
      title: d.title,
      date: d.date,
      occasion: d.occasion,
      recipient_name: d.recipientName,
      recipient_id: d.recipientId || null,
      relationship: d.relationship || null,
    })
    .select("*")
    .single();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(mapReminderRow(data), 201);
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuthUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return jsonError(400, "VALIDATION_ERROR", "ID pengingat wajib diisi.");
  }

  const { error } = await auth.supabase
    .from("important_dates")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.authUser.id);

  if (error) return jsonError(500, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
