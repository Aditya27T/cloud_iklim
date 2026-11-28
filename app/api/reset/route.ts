import { cekApiKey } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase";

// POST /api/reset
// Menghapus data sensor, status, laporan, dan foto supaya demo bisa diulang.
export async function POST(req: Request) {
  const ditolak = cekApiKey(req);
  if (ditolak) return ditolak;

  try {
    const db = supabaseServer();

    // Hapus file foto dulu (daftarnya ada di tabel laporan), per 100 file.
    const { data: foto, error: e1 } = await db
      .from("laporan_warga")
      .select("foto_path")
      .limit(1000);
    if (e1) throw e1;
    const paths = (foto ?? [])
      .map((f: { foto_path: string | null }) => f.foto_path)
      .filter((p: string | null): p is string => Boolean(p));
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await db.storage.from("laporan").remove(paths.slice(i, i + 100));
      if (error) throw error;
    }

    for (const tabel of ["status_log", "sensor_log", "laporan_warga"]) {
      const { error } = await db.from(tabel).delete().gt("id", 0);
      if (error) throw error;
    }
    return Response.json({ ok: true, pesan: "Data demo dihapus" });
  } catch (err) {
    console.error("POST /api/reset gagal:", err);
    return Response.json({ error: "Gagal reset data" }, { status: 500 });
  }
}
