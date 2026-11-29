import { after } from "next/server";
import { cekApiKey } from "@/lib/auth";
import { query } from "@/lib/db";
import { bacaDataSensor } from "@/lib/input";
import { tulisPesan } from "@/lib/gemini";
import { ambilValidasi } from "@/lib/validasi";
import {
  JENDELA_LAJU_DETIK,
  alasanStatus,
  buatPesan,
  hitungLaju,
  tentukanStatus,
} from "@/lib/status";

export const maxDuration = 30; // detik, memberi waktu untuk Gemini di Vercel

// POST /api/sensor
// Body JSON: { "tinggi_air": 88, "status_hujan": true }
// Dikirim oleh bridge MQTT. Waktu dicatat oleh server.
export async function POST(req: Request) {
  const ditolak = cekApiKey(req);
  if (ditolak) return ditolak;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Body harus berupa JSON" }, { status: 400 });
  }
  const data = bacaDataSensor(body);
  if (typeof data === "string") {
    return Response.json({ error: data }, { status: 400 });
  }
  const { tinggi, hujan } = data;

  try {
    const sekarang = new Date();

    // Acuan laju, diambil SEBELUM menyimpan data baru:
    // 1) bacaan tertua dalam 60 detik terakhir, 2) kalau tidak ada, bacaan terakhir.
    const batas = new Date(sekarang.getTime() - JENDELA_LAJU_DETIK * 1000);
    type Acuan = { tinggi_air: string; created_at: string };
    let [acuan] = await query<Acuan>(
      `select tinggi_air, created_at from sensor_log
       where created_at >= $1 order by created_at asc, id asc limit 1`,
      [batas],
    );
    if (!acuan) {
      [acuan] = await query<Acuan>(
        `select tinggi_air, created_at from sensor_log
         order by created_at desc, id desc limit 1`,
      );
    }

    const [statusLama] = await query<{
      status: string;
      status_hujan: boolean;
      pesan: string | null;
    }>(
      `select status, status_hujan, pesan from status_log
       order by created_at desc, id desc limit 1`,
    );

    await query(
      "insert into sensor_log (tinggi_air, status_hujan, created_at) values ($1, $2, $3)",
      [tinggi, hujan, sekarang],
    );

    const laju = hitungLaju(acuan ?? null, tinggi, sekarang);
    const status = tentukanStatus(tinggi, laju);
    const alasan = alasanStatus(tinggi, status);

    // Pesan baru hanya dibuat kalau status atau kondisi hujan berubah (hemat kuota).
    const berubah =
      !statusLama || statusLama.status !== status || statusLama.status_hujan !== hujan;
    const pesanBawaan = buatPesan(status, hujan);
    const pesan: string = berubah ? pesanBawaan : (statusLama.pesan ?? pesanBawaan);

    // Validasi foto hanya penanda: kalau gagal, peringatan tetap harus tersimpan.
    let validasi = "Belum ada";
    try {
      validasi = await ambilValidasi(status);
    } catch (err) {
      console.error("Validasi foto gagal:", err);
    }

    const [baris] = await query<{ id: number }>(
      `insert into status_log
         (status, tinggi_air, laju_kenaikan, status_hujan, validasi_foto, alasan, pesan, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id`,
      [status, tinggi, laju, hujan, validasi, alasan, pesan, sekarang],
    );

    // Peringatan sudah tersimpan. Pesan Gemini menyusul setelah respons dikirim,
    // dan terbaca dashboard pada pengambilan data berikutnya.
    if (berubah) {
      after(async () => {
        const pesanAI = await tulisPesan(status, hujan);
        if (!pesanAI) return;
        try {
          await query("update status_log set pesan = $1 where id >= $2 and pesan = $3", [
            pesanAI,
            baris.id,
            pesanBawaan,
          ]);
        } catch (err) {
          console.error("Gagal menyimpan pesan Gemini:", err);
        }
      });
    }

    return Response.json({
      status,
      tinggi_air: tinggi,
      laju_kenaikan: laju,
      alasan,
      validasi_foto: validasi,
      pesan,
    });
  } catch (err) {
    console.error("POST /api/sensor gagal:", err);
    return Response.json({ error: "Gagal memproses data sensor" }, { status: 500 });
  }
}
