import { NextRequest } from "next/server";
import { jsonError, jsonSuccess, requireAdminUser } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const [
    { data: orders, error: ordErr },
    { data: inventory },
    { count: productsCount },
    { count: customersCount },
  ] = await Promise.all([
    auth.supabase
      .from("orders")
      .select("id, order_number, customer_name, status, total, created_at")
      .order("created_at", { ascending: false }),
    auth.supabase.from("inventory_items").select("current_stock, min_stock"),
    auth.supabase.from("products").select("id", { count: "exact", head: true }),
    auth.supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "CUSTOMER"),
  ]);

  if (ordErr) return jsonError(500, "DB_ERROR", ordErr.message);

  const allOrders = orders || [];
  const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pendingOrders = allOrders.filter(
    (o) => o.status !== "SELESAI"
  ).length;
  const lowStockCount = (inventory || []).filter(
    (i) => Number(i.current_stock ?? 0) <= Number(i.min_stock ?? 0)
  ).length;

  return jsonSuccess({
    totalOrders: allOrders.length,
    totalRevenue,
    pendingOrders,
    lowStockCount,
    productsCount: productsCount || 0,
    customersCount: customersCount || 0,
    recentOrders: allOrders.slice(0, 5).map((o) => ({
      id: String(o.id),
      orderNumber: String(o.order_number),
      customerName: String(o.customer_name),
      status: String(o.status),
      total: Number(o.total || 0),
      createdAt: String(o.created_at),
    })),
  });
}
