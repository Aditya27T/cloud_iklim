import { supabaseServer } from "@/lib/supabase";
import { jenisGambar } from "@/lib/input";
import { nilaiFoto } from "@/lib/gemini";
import { ambilValidasi } from "@/lib/validasi";

export const maxDuration = 30;

const BUCKET = "laporan";
const MAKS_FOTO = 4 * 1024 * 1024; // Vercel membatasi body request sekitar 4,5 MB
const MAKS_PER_MENIT = 10; // rem sederhana agar kuota Gemini & storage tidak dihabiskan

const salah = (error: string, status = 400) => Response.json({ error }, { status });

// POST /api/laporan  (multipart/form-data: foto, lokasi, keterangan)
// Terbuka untuk warga, jadi tidak memakai API key.
export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return salah("Kirim sebagai multipart/form-data");
  }

  const teks = (nama: string) => {
    const v = form.get(nama);
    return typeof v === "string" ? v.trim() : "";
  };
  const lokasi = teks("lokasi");
  const keterangan = teks("keterangan");
  const foto = form.get("foto");

  if (!lokasi || lokasi.length > 100) return salah("lokasi wajib diisi (maks 100 huruf)");
  if (keterangan.length > 500) return salah("keterangan maksimal 500 huruf");
  if (!(foto instanceof File) || foto.size === 0) return salah("foto wajib diunggah");
  if (foto.size > MAKS_FOTO) return salah("Ukuran foto maksimal 4 MB", 413);

  const isi = Buffer.from(await foto.arrayBuffer());
  const jenis = jenisGambar(isi);
  if (!jenis) return salah("Foto harus JPG, PNG, atau WEBP", 415);

  try {
    const db = supabaseServer();

    const semenitLalu = new Date(Date.now() - 60_000).toISOString();
    const { count, error: e0 } = await db
      .from("laporan_warga")
      .select("id", { count: "exact", head: true })
      .gte("created_at", semenitLalu);
    if (e0) throw e0;
    if ((count ?? 0) >= MAKS_PER_MENIT) {
      return salah("Terlalu banyak laporan. Coba lagi sebentar.", 429);
    }

    // 1) Simpan foto
    const path = `${crypto.randomUUID()}.${jenis.ext}`;
    const { error: e1 } = await db.storage
      .from(BUCKET)
      .upload(path, isi, { contentType: jenis.mime });
    if (e1) throw e1;
    const fotoUrl = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

    // 2) Simpan laporan lebih dulu, supaya tetap tercatat walau Gemini gagal
    const { data: baris, error: e2 } = await db
      .from("laporan_warga")
      .insert({ lokasi, keterangan: keterangan || null, foto_url: fotoUrl, foto_path: path })
      .select("id, lokasi, keterangan, foto_url, created_at")
      .single();
    if (e2) {
      await db.storage.from(BUCKET).remove([path]); // jangan tinggalkan foto yatim
      throw e2;
    }

    // 3) Penilaian Gemini + validasi ganda. Kegagalan di sini tidak membatalkan laporan.
    const nilai = await nilaiFoto(isi.toString("base64"), jenis.mime);
    if (nilai) {
      try {
        const { error: e3 } = await db
          .from("laporan_warga")
          .update({ genangan_terlihat: nilai.genangan, hasil_gemini: nilai.penjelasan })
          .eq("id", baris.id);
        if (e3) throw e3;
        await perbaruiValidasi(db);
      } catch (err) {
        console.error("Gagal menyimpan hasil penilaian:", err);
      }
    }

    return Response.json(
      {
        ...baris,
        genangan_terlihat: nilai?.genangan ?? null,
        hasil_gemini: nilai?.penjelasan ?? null,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/laporan gagal:", err);
    return salah("Gagal menyimpan laporan", 500);
  }
}

/** Memperbarui penanda validasi pada status terbaru. Status banjirnya tidak diubah. */
async function perbaruiValidasi(db: ReturnType<typeof supabaseServer>) {
  const { data: terakhir, error } = await db
    .from("status_log")
    .select("id, status")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!terakhir) return;
  const validasi = await ambilValidasi(db, terakhir.status);
  const hasil = await db
    .from("status_log")
    .update({ validasi_foto: validasi })
    .eq("id", terakhir.id);
  if (hasil.error) throw hasil.error;
}

// GET /api/laporan : 20 laporan terbaru untuk dashboard
export async function GET() {
  try {
    const db = supabaseServer();
    const { data, error } = await db
      .from("laporan_warga")
      .select("id, lokasi, keterangan, foto_url, genangan_terlihat, hasil_gemini, created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw error;
    return Response.json({ laporan: data ?? [] });
  } catch (err) {
    console.error("GET /api/laporan gagal:", err);
    return salah("Gagal mengambil laporan", 500);
  }
}
