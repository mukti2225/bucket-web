import { NextRequest } from "next/server";
import { jsonError, jsonSuccess, requireAdminUser } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const [{ data: profiles, error: profErr }, { data: orders }] = await Promise.all([
    auth.supabase
      .from("profiles")
      .select("id, name, email, phone, role, created_at")
      .eq("role", "CUSTOMER")
      .order("created_at", { ascending: false }),
    auth.supabase
      .from("orders")
      .select("user_id, total, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (profErr) return jsonError(500, "DB_ERROR", profErr.message);

  const statsMap = new Map<
    string,
    { ordersCount: number; totalSpend: number; lastOrder: string | null }
  >();

  for (const o of orders || []) {
    const uid = o.user_id ? String(o.user_id) : "";
    if (!uid) continue;
    const prev = statsMap.get(uid) || {
      ordersCount: 0,
      totalSpend: 0,
      lastOrder: null,
    };
    prev.ordersCount += 1;
    prev.totalSpend += Number(o.total || 0);
    if (!prev.lastOrder) {
      prev.lastOrder = String(o.created_at);
    }
    statsMap.set(uid, prev);
  }

  return jsonSuccess(
    (profiles || []).map((p) => {
      const st = statsMap.get(String(p.id)) || {
        ordersCount: 0,
        totalSpend: 0,
        lastOrder: null,
      };
      return {
        id: String(p.id),
        name: String(p.name || p.email),
        email: String(p.email),
        phone: String(p.phone || "-"),
        ordersCount: st.ordersCount,
        totalSpend: st.totalSpend,
        lastOrder: st.lastOrder,
      };
    })
  );
}
