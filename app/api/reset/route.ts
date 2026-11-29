import { cekApiKey } from "@/lib/auth";
import { query } from "@/lib/db";
import { hapusFoto } from "@/lib/foto";

// POST /api/reset
// Menghapus data sensor, status, laporan, dan foto supaya demo bisa diulang.
export async function POST(req: Request) {
  const ditolak = cekApiKey(req);
  if (ditolak) return ditolak;

  try {
    // Hapus file foto dulu (daftarnya ada di tabel laporan)
    const foto = await query<{ foto_path: string | null }>(
      "select foto_path from laporan_warga where foto_path is not null",
    );
    for (const f of foto) await hapusFoto(f.foto_path!);

    // Satu perintah, jadi ketiga tabel dikosongkan sekaligus
    await query("truncate status_log, sensor_log, laporan_warga restart identity");
    return Response.json({ ok: true, pesan: "Data demo dihapus" });
  } catch (err) {
    console.error("POST /api/reset gagal:", err);
    return Response.json({ error: "Gagal reset data" }, { status: 500 });
  }
}
