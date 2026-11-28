// Pemeriksaan data masuk. Murni fungsi agar mudah diuji.

export type DataSensor = { tinggi: number; hujan: boolean };

/** Mengembalikan data bersih, atau teks pesan error. */
export function bacaDataSensor(body: unknown): DataSensor | string {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return "Body harus berupa objek JSON";
  }
  const { tinggi_air, status_hujan } = body as Record<string, unknown>;

  // Number("") dan Number([]) menghasilkan 0, jadi tipe harus dicek dulu.
  // Kalau tidak, data rusak bisa tercatat sebagai 0 cm (terlihat "Normal").
  const angka =
    typeof tinggi_air === "number"
      ? tinggi_air
      : typeof tinggi_air === "string" && tinggi_air.trim() !== ""
        ? Number(tinggi_air)
        : NaN;
  if (!Number.isFinite(angka) || angka < 0 || angka > 500) {
    return "tinggi_air harus angka 0 sampai 500 (cm)";
  }

  const hujan = bacaHujan(status_hujan);
  if (hujan === null) return "status_hujan harus true/false";
  return { tinggi: angka, hujan };
}

function bacaHujan(nilai: unknown): boolean | null {
  if (nilai === undefined) return false;
  if (typeof nilai === "boolean") return nilai;
  const teks = String(nilai).trim().toLowerCase();
  if (["true", "1", "hujan", "ya"].includes(teks)) return true;
  if (["false", "0", "tidak", "tidak hujan", "cerah"].includes(teks)) return false;
  return null;
}

/** Jenis gambar dilihat dari isi file, bukan dari nama/tipe yang diklaim pengirim. */
export function jenisGambar(b: Uint8Array): { mime: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  const teks = (a: number, z: number) => String.fromCharCode(...b.slice(a, z));
  if (teks(0, 4) === "RIFF" && teks(8, 12) === "WEBP") {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}
