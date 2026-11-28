import { supabaseServer } from "@/lib/supabase";
import { formatWaktu } from "@/lib/status";

type Bacaan = { tinggi_air: number | string; created_at: string };

// GET /api/status
// Status terbaru + data grafik (30 bacaan terakhir) untuk dashboard.
export async function GET() {
  try {
    const db = supabaseServer();

    const { data: terakhir, error: e1 } = await db
      .from("status_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (e1) throw e1;

    const { data: bacaan, error: e2 } = await db
      .from("sensor_log")
      .select("tinggi_air, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (e2) throw e2;

    const grafik = ((bacaan ?? []) as Bacaan[])
      .reverse()
      .map((b) => ({ waktu: formatWaktu(b.created_at), cm: Number(b.tinggi_air) }));

    if (!terakhir) {
      return Response.json({
        status: "Normal",
        tinggi_air: 0,
        laju_kenaikan: 0,
        hujan_hulu: false,
        validasi_foto: "Belum ada",
        alasan: null,
        pesan: "Belum ada data sensor.",
        diperbarui: null,
        grafik,
      });
    }

    return Response.json({
      status: terakhir.status,
      tinggi_air: Number(terakhir.tinggi_air),
      laju_kenaikan: Number(terakhir.laju_kenaikan),
      hujan_hulu: terakhir.status_hujan,
      validasi_foto: terakhir.validasi_foto,
      alasan: terakhir.alasan,
      pesan: terakhir.pesan,
      diperbarui: terakhir.created_at,
      grafik,
    });
  } catch (err) {
    console.error("GET /api/status gagal:", err);
    return Response.json({ error: "Gagal mengambil status" }, { status: 500 });
  }
}
