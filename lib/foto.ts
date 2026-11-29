import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Foto disimpan di folder "uploads" pada komputer yang menjalankan server.
const POLA_NAMA = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function lokasiFoto(nama: string): string | null {
  // Nama diperiksa ketat agar tidak bisa dipakai membaca file lain
  return POLA_NAMA.test(nama)
    ? path.join(process.cwd(), "uploads", nama)
    : null;
}

export async function simpanFoto(nama: string, isi: Buffer) {
  const tujuan = lokasiFoto(nama);
  if (!tujuan) throw new Error("Nama foto tidak sah");
  await mkdir(path.dirname(tujuan), { recursive: true });
  await writeFile(tujuan, isi);
}

export async function hapusFoto(nama: string) {
  const tujuan = lokasiFoto(nama);
  if (!tujuan) return;
  await unlink(tujuan).catch((err) => {
    if (err.code !== "ENOENT") throw err; // sudah tidak ada: abaikan
  });
}
