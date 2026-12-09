import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  jsonError,
  jsonSuccess,
  requireAdminUser,
} from "@/lib/supabase/server";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi."),
  description: z.string().trim().default(""),
});

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export async function GET() {
  const supabase = createSupabaseServerClient();
  const [{ data: categories, error }, { data: products }] = await Promise.all([
    supabase.from("categories").select("*").order("created_at", { ascending: true }),
    supabase.from("products").select("category"),
  ]);

  if (error) return jsonError(500, "DB_ERROR", error.message);

  const countMap = new Map<string, number>();
  for (const p of products || []) {
    const cat = String(p.category || "");
    countMap.set(cat, (countMap.get(cat) || 0) + 1);
  }

  return jsonSuccess(
    (categories || []).map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      name: String(c.name),
      description: String(c.description || ""),
      count: countMap.get(String(c.name)) || 0,
    }))
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data kategori tidak valid.");
  }

  const slug = toSlug(parsed.data.name);
  const { data, error } = await auth.supabase
    .from("categories")
    .insert({
      slug,
      name: parsed.data.name,
      description: parsed.data.description,
    })
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(
    {
      id: String(data.id),
      slug: String(data.slug),
      name: String(data.name),
      description: String(data.description || ""),
      count: 0,
    },
    201
  );
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID kategori wajib diisi.");

  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Data kategori tidak valid.");
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) {
    updates.name = parsed.data.name;
    updates.slug = toSlug(parsed.data.name);
  }
  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description;
  }

  const { data, error } = await auth.supabase
    .from("categories")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess({
    id: String(data.id),
    slug: String(data.slug),
    name: String(data.name),
    description: String(data.description || ""),
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminUser(request);
  if (!auth.ok) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return jsonError(400, "VALIDATION_ERROR", "ID kategori wajib diisi.");

  const { error } = await auth.supabase.from("categories").delete().eq("id", id);
  if (error) return jsonError(400, "DB_ERROR", error.message);
  return jsonSuccess(true);
}
