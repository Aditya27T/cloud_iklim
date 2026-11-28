import { after } from "next/server";
import { cekApiKey } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase";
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
    const db = supabaseServer();
    const sekarang = new Date();

    // Acuan laju, diambil SEBELUM menyimpan data baru:
    // 1) bacaan tertua dalam 60 detik terakhir, 2) kalau tidak ada, bacaan terakhir.
    const batas = new Date(sekarang.getTime() - JENDELA_LAJU_DETIK * 1000);
    const dalamJendela = await db
      .from("sensor_log")
      .select("tinggi_air, created_at")
      .gte("created_at", batas.toISOString())
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (dalamJendela.error) throw dalamJendela.error;

    let acuan = dalamJendela.data;
    if (!acuan) {
      const terakhir = await db
        .from("sensor_log")
        .select("tinggi_air, created_at")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (terakhir.error) throw terakhir.error;
      acuan = terakhir.data;
    }

    const { data: statusLama, error: e1 } = await db
      .from("status_log")
      .select("status, status_hujan, pesan")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (e1) throw e1;

    const { error: e2 } = await db.from("sensor_log").insert({
      tinggi_air: tinggi,
      status_hujan: hujan,
      created_at: sekarang.toISOString(),
    });
    if (e2) throw e2;

    const laju = hitungLaju(acuan, tinggi, sekarang);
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
      validasi = await ambilValidasi(db, status);
    } catch (err) {
      console.error("Validasi foto gagal:", err);
    }

    const { data: baris, error: e3 } = await db
      .from("status_log")
      .insert({
        status,
        tinggi_air: tinggi,
        laju_kenaikan: laju,
        status_hujan: hujan,
        validasi_foto: validasi,
        alasan,
        pesan,
        created_at: sekarang.toISOString(),
      })
      .select("id")
      .single();
    if (e3) throw e3;

    // Peringatan sudah tersimpan. Pesan Gemini menyusul setelah respons dikirim,
    // lalu dashboard menerimanya lewat Realtime (event UPDATE).
    if (berubah) {
      after(async () => {
        const pesanAI = await tulisPesan(status, hujan);
        if (!pesanAI) return;
        const { error } = await db
          .from("status_log")
          .update({ pesan: pesanAI })
          .gte("id", baris.id)
          .eq("pesan", pesanBawaan);
        if (error) console.error("Gagal menyimpan pesan Gemini:", error);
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
