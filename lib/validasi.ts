import { query } from "./db";
import { JENDELA_FOTO_MENIT, tentukanValidasi, type Status } from "./status";

/** Menghitung validasi foto dari laporan dalam 30 menit terakhir. */
export async function ambilValidasi(status: Status) {
  const sejak = new Date(Date.now() - JENDELA_FOTO_MENIT * 60_000);
  const baris = await query<{ genangan_terlihat: boolean | null }>(
    "select genangan_terlihat from laporan_warga where created_at >= $1",
    [sejak],
  );
  return tentukanValidasi(
    status,
    baris.map((l) => l.genangan_terlihat),
  );
}
