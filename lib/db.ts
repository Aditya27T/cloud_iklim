import { Pool, type QueryResultRow } from "pg";

// Koneksi PostgreSQL, HANYA untuk server. Jangan di-import dari komponen "use client".
// Pengaturan dari .env.local: PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE
// (dibaca otomatis oleh library pg), atau satu variabel DATABASE_URL.
const simpan = globalThis as unknown as { poolPg?: Pool };

function ambilPool(): Pool {
  if (!process.env.DATABASE_URL && !process.env.PGDATABASE) {
    throw new Error("PGDATABASE atau DATABASE_URL belum diisi di .env.local");
  }
  // Disimpan di globalThis agar tidak membuat pool baru setiap kode dimuat ulang
  if (!simpan.poolPg) {
    simpan.poolPg = new Pool({
      connectionString: process.env.DATABASE_URL || undefined,
      max: 5,
      connectionTimeoutMillis: 5000,
    });
    simpan.poolPg.on("error", (err) => console.error("Koneksi PostgreSQL:", err.message));
  }
  return simpan.poolPg;
}

/** Menjalankan query. Nilai dari pengguna WAJIB lewat parameter ($1, $2, ...). */
export async function query<T extends QueryResultRow = QueryResultRow>(
  teks: string,
  nilai: unknown[] = [],
): Promise<T[]> {
  const hasil = await ambilPool().query<T>(teks, nilai);
  return hasil.rows;
}
