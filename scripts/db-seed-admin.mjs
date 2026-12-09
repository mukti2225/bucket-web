import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const { Client } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  const databaseUrl = process.env.DATABASE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!databaseUrl || !supabaseUrl || !supabaseKey) {
    console.error(
      "Error: Pastikan DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sudah diset di .env.local."
    );
    process.exit(1);
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@floretta.id").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminFloretta123!";
  const adminName = process.env.ADMIN_NAME || "Admin Florétta";
  const adminPhone = process.env.ADMIN_PHONE || "081200000000";

  const isLocalDb =
    databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

  const pgClient = new Client({
    connectionString: databaseUrl,
    ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  try {
    await pgClient.connect();

    const existingRes = await pgClient.query(
      "select id from auth.users where lower(email) = $1 limit 1",
      [adminEmail]
    );

    let userId = existingRes.rows[0]?.id;

    if (!userId) {
      console.log(`Membuat akun admin baru (${adminEmail}) via Supabase Auth...`);
      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { data, error } = await supabase.auth.signUp({
        email: adminEmail,
        password: adminPassword,
        options: {
          data: {
            name: adminName,
            phone: adminPhone,
            role: "ADMIN",
          },
        },
      });

      if (error || !data.user) {
        throw new Error(error?.message || "Gagal membuat user admin di Supabase Auth.");
      }
      userId = data.user.id;
    } else {
      console.log(`Akun ${adminEmail} sudah ada, memperbarui role menjadi ADMIN...`);
    }

    await pgClient.query(
      `update auth.users
       set email_confirmed_at = coalesce(email_confirmed_at, now()),
           raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
             'name', $2::text,
             'phone', $3::text,
             'role', 'ADMIN'
           )
       where id = $1`,
      [userId, adminName, adminPhone]
    );

    await pgClient.query(
      `insert into public.profiles (id, name, email, phone, role)
       values ($1, $2, $3, $4, 'ADMIN')
       on conflict (id) do update
         set name = excluded.name,
             email = excluded.email,
             phone = excluded.phone,
             role = 'ADMIN',
             updated_at = now()`,
      [userId, adminName, adminEmail, adminPhone]
    );

    console.log("Seeder admin berhasil!");
    console.log(`Email    : ${adminEmail}`);
    console.log(`Password : ${adminPassword}`);
    console.log(`Role     : ADMIN`);
  } catch (err) {
    console.error("Seeder admin gagal:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await pgClient.end().catch(() => {});
  }
}

void main();
