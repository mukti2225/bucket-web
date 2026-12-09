import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
  requireAdminUser,
} from "@/lib/supabase/server";

const settingsSchema = z.object({
  storeName: z.string().trim().min(1),
  cutoffTime: z.string().trim().min(1),
  deliveryFee: z.number().int().nonnegative(),
  announcement: z.string().trim().default(""),
});

const DEFAULT_SETTINGS = {
  storeName: "Florétta Florist & Gifting",
  cutoffTime: "15:00",
  deliveryFee: 30000,
  announcement:
    "Lebih dari sekadar bunga, untuk setiap cerita berharga. | Pengiriman Hari yang Sama Tersedia",
};

export async function GET() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  if (error) return jsonError(500, "DB_ERROR", error.message);
  if (!data) return jsonSuccess(DEFAULT_SETTINGS);

  return jsonSuccess({
    storeName: String(data.store_name),
    cutoffTime: String(data.cutoff_time),
    deliveryFee: Number(data.delivery_fee ?? 30000),
    announcement: String(data.announcement || ""),
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data pengaturan tidak valid.");
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("store_settings")
    .upsert(
      {
        id: "default",
        store_name: d.storeName,
        cutoff_time: d.cutoffTime,
        delivery_fee: d.deliveryFee,
        announcement: d.announcement,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);

  return jsonSuccess({
    storeName: String(data.store_name),
    cutoffTime: String(data.cutoff_time),
    deliveryFee: Number(data.delivery_fee ?? 30000),
    announcement: String(data.announcement || ""),
  });
}
