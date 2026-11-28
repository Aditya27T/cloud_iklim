// Logika penentuan status banjir. Murni fungsi (tanpa database) agar mudah diuji.

export type Status = "Normal" | "Waspada" | "Awas";
export type ValidasiFoto = "Belum ada" | "Sesuai" | "Tidak sesuai";

export const BATAS_WASPADA = 80; // cm
export const BATAS_AWAS = 105; // cm
export const LAJU_CEPAT = 20; // cm per menit
export const BATAS_PANTAU = 60; // cm, kenaikan cepat baru dihitung mulai tinggi ini
export const JENDELA_LAJU_DETIK = 60; // laju dibandingkan dengan data dalam rentang ini
export const JENDELA_FOTO_MENIT = 30; // laporan foto yang lebih lama tidak dihitung

const NAMA: Status[] = ["Normal", "Waspada", "Awas"];

export type BacaanSebelumnya = { tinggi_air: number | string; created_at: string } | null;

/**
 * Laju kenaikan dalam cm per menit.
 * "acuan" = bacaan TERTUA dalam 60 detik terakhir (atau bacaan terakhir jika tidak ada).
 * Jeda di bawah 60 detik TIDAK diperbesar: naik 1 cm dalam 1 detik dihitung 1, bukan 60.
 * Dengan begitu getaran kecil sensor tidak langsung menaikkan status.
 */
export function hitungLaju(
  acuan: BacaanSebelumnya,
  tinggiSekarang: number,
  waktuSekarang: Date,
): number {
  if (!acuan) return 0;
  const detik =
    (waktuSekarang.getTime() - new Date(acuan.created_at).getTime()) / 1000;
  const menit = Math.max(detik, JENDELA_LAJU_DETIK) / 60;
  const laju = (tinggiSekarang - Number(acuan.tinggi_air)) / menit;
  return Math.round(laju * 10) / 10;
}

function levelAmbang(tinggi: number): number {
  return tinggi >= BATAS_AWAS ? 2 : tinggi >= BATAS_WASPADA ? 1 : 0;
}

/** Aturan: >=105 Awas, >=80 Waspada. Naik cepat (>20 cm/mnt) menaikkan satu level. */
export function tentukanStatus(tinggi: number, laju: number): Status {
  let level = levelAmbang(tinggi);
  if (laju > LAJU_CEPAT && tinggi >= BATAS_PANTAU && level < 2) level += 1;
  return NAMA[level];
}

/** Menjelaskan MENGAPA status tersebut muncul. */
export function alasanStatus(tinggi: number, status: Status): string {
  const level = levelAmbang(tinggi);
  if (NAMA.indexOf(status) > level) return "Kenaikan cepat";
  if (level === 2) return `Tinggi air mencapai batas Awas (${BATAS_AWAS} cm)`;
  if (level === 1) return `Tinggi air mencapai batas Waspada (${BATAS_WASPADA} cm)`;
  return "Di bawah batas Waspada";
}

/**
 * Pesan bawaan (dipakai jika Gemini belum/tidak bisa dipakai).
 * Sengaja tanpa angka, karena pesan dipakai ulang selama status tidak berubah.
 */
export function buatPesan(status: Status, hujan: boolean): string {
  const tambahan = hujan ? " Hujan terdeteksi di hulu." : "";
  switch (status) {
    case "Awas":
      return `Status AWAS. Segera menuju titik evakuasi dan ikuti arahan petugas.${tambahan}`;
    case "Waspada":
      return `Status Waspada. Siapkan barang penting dan pantau terus informasi.${tambahan}`;
    default:
      return `Kondisi normal. Tetap pantau informasi.${tambahan}`;
  }
}

/**
 * Validasi ganda sensor + foto. Hanya sebagai penanda, TIDAK mengubah status.
 * hasilFoto = daftar "genangan_terlihat" dari laporan terbaru (null = belum dinilai).
 */
export function tentukanValidasi(
  status: Status,
  hasilFoto: (boolean | null)[],
): ValidasiFoto {
  const dinilai = hasilFoto.filter((h) => h !== null);
  if (dinilai.length === 0) return "Belum ada";
  const adaGenangan = dinilai.includes(true);
  return adaGenangan === (status !== "Normal") ? "Sesuai" : "Tidak sesuai";
}

/** Format jam WIB untuk label grafik, contoh: 14.02.30 */
export function formatWaktu(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .format(new Date(iso))
    .replaceAll(":", ".");
}
