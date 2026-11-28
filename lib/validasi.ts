import type { supabaseServer } from "./supabase";
import { JENDELA_FOTO_MENIT, tentukanValidasi, type Status } from "./status";

/** Menghitung validasi foto dari laporan dalam 30 menit terakhir. */
export async function ambilValidasi(
  db: ReturnType<typeof supabaseServer>,
  status: Status,
) {
  const sejak = new Date(Date.now() - JENDELA_FOTO_MENIT * 60_000).toISOString();
  const { data, error } = await db
    .from("laporan_warga")
    .select("genangan_terlihat")
    .gte("created_at", sejak);
  if (error) throw error;
  return tentukanValidasi(
    status,
    (data ?? []).map((l: { genangan_terlihat: boolean | null }) => l.genangan_terlihat),
  );
}
