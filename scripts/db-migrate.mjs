import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";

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
  if (!databaseUrl) {
    console.error(
      "Error: DATABASE_URL belum diset di .env.local.\n" +
        "Ambil PostgreSQL connection string dari Supabase Dashboard -> Project Settings -> Database,\n" +
        'lalu tambahkan ke .env.local: DATABASE_URL="postgresql://..."'
    );
    process.exit(1);
  }

  const schemaPath = path.join(rootDir, "supabase", "schema.sql");
  if (!fs.existsSync(schemaPath)) {
    console.error(`Error: File schema tidak ditemukan di ${schemaPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(schemaPath, "utf8");
  const isLocalDb =
    databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

  const client = new Client({
    connectionString: databaseUrl,
    ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  try {
    console.log("Menghubungkan ke database PostgreSQL...");
    await client.connect();
    console.log("Menjalankan migrasi supabase/schema.sql...");
    await client.query(sql);
    console.log("Migrasi berhasil dijalankan!");
  } catch (err) {
    console.error("Migrasi gagal:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

void main();
