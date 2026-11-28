// Alat uji backend tanpa frontend/simulator.
// Pakai (dari folder cloud_iklim, saat `npm run dev` sedang jalan di terminal lain):
//   node scripts/kirim.mjs 88            kirim tinggi air 88 cm
//   node scripts/kirim.mjs 88 hujan      kirim 88 cm + status hujan
//   node scripts/kirim.mjs banjir        simulasi 40 > 62 > 88 > 110 > 122 (jeda 4 detik)
//   node scripts/kirim.mjs status        lihat status terbaru
//   node scripts/kirim.mjs reset         hapus semua data demo
import { muatEnv } from "./env.mjs";

muatEnv();
const kunci = process.env.SENSOR_API_KEY || "";
const BASE = process.env.BASE_URL || "http://localhost:3000";
const headers = { "Content-Type": "application/json", "x-api-key": kunci };

async function panggil(path, opsi = {}) {
  const res = await fetch(BASE + path, { headers, ...opsi });
  const teks = await res.text();
  let isi;
  try { isi = JSON.parse(teks); } catch { isi = teks; }
  console.log(res.status, JSON.stringify(isi, null, 2));
}

const kirim = (cm, hujan) =>
  panggil("/api/sensor", {
    method: "POST",
    body: JSON.stringify({ tinggi_air: cm, status_hujan: hujan }),
  });

const [perintah, opsi] = process.argv.slice(2);
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  if (perintah === "status") await panggil("/api/status");
  else if (perintah === "reset") await panggil("/api/reset", { method: "POST" });
  else if (perintah === "banjir") {
    for (const cm of [40, 62, 88, 110, 122]) {
      console.log(`--- kirim ${cm} cm`);
      await kirim(cm, true);
      await tidur(4000);
    }
  } else if (perintah && !Number.isNaN(Number(perintah))) {
    await kirim(Number(perintah), opsi === "hujan");
  } else {
    console.log("Perintah: <angka cm> [hujan] | banjir | status | reset");
  }
} catch (e) {
  console.error("Gagal terhubung. Pastikan `npm run dev` sedang berjalan.", e.message);
}
