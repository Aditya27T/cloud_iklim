// Mengubah pesan MQTT menjadi format yang diterima POST /api/sensor.
// >>> Kalau format pesan simulator berbeda, cukup ubah file ini. <<<
export function ubahPayload(teks) {
  let isi;
  try {
    isi = JSON.parse(teks);
  } catch {
    return null;
  }
  // Bentuk paling sederhana: hanya angka, contoh "88"
  if (typeof isi === "number") return { tinggi_air: isi };
  if (typeof isi !== "object" || isi === null || Array.isArray(isi)) return null;

  const tinggi_air = isi.tinggi_air ?? isi.tinggi_air_cm ?? isi.tinggi;
  if (tinggi_air === undefined || tinggi_air === null) return null;
  const hasil = { tinggi_air };
  const hujan = isi.status_hujan ?? isi.hujan;
  if (hujan !== undefined && hujan !== null) hasil.status_hujan = hujan;
  return hasil;
}
