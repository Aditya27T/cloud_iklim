"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/navbar";
import { useStatus } from "@/components/pakai-status";

const MAKS_FOTO = 4 * 1024 * 1024; // sama dengan batas di backend
const WARNA = { Awas: "#B3261E", Waspada: "#8A5A00", Normal: "#1B6B42" };

/** Mengecilkan foto HP (sisi terpanjang 1600 px) supaya tidak melebihi batas. */
async function kecilkanFoto(file: File): Promise<File> {
  try {
    const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
    const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const ctx = kanvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // latar putih untuk gambar transparan
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();
    const blob = await new Promise<Blob | null>((ok) =>
      kanvas.toBlob(ok, "image/jpeg", 0.8),
    );
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // format tidak bisa dibaca browser: biar backend yang memeriksa
  }
}

export default function Lapor() {
  const [lokasi, setLokasi] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [sukses, setSukses] = useState("");
  const [error, setError] = useState("");
  const inputFoto = useRef<HTMLInputElement>(null);
  const { data, gagal } = useStatus();

  // Bersihkan memori pratinjau saat foto diganti
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  function pilihFoto(file: File | null) {
    setFoto(file);
    setPratinjau(file ? URL.createObjectURL(file) : "");
    setSukses("");
    setError("");
  }

  async function kirim() {
    setSukses("");
    setError("");
    if (!foto) return setError("Pilih foto genangan dulu.");
    if (!lokasi.trim()) return setError("Lokasi wajib diisi.");

    setMengirim(true);
    try {
      const siap = await kecilkanFoto(foto);
      if (siap.size > MAKS_FOTO) {
        setError("Foto terlalu besar. Maksimal 4 MB.");
        return;
      }
      const form = new FormData();
      form.set("foto", siap);
      form.set("lokasi", lokasi.trim());
      form.set("keterangan", keterangan.trim());

      const res = await fetch("/api/laporan", { method: "POST", body: form });
      const hasil = await res.json().catch(() => null);
      if (!res.ok || !hasil) {
        setError(hasil?.error ?? `Gagal mengirim (kode ${res.status}).`);
        return;
      }

      setSukses(
        hasil.genangan_terlihat === true
          ? "Laporan diterima. Pemeriksaan otomatis melihat genangan pada foto."
          : hasil.genangan_terlihat === false
            ? "Laporan diterima. Pemeriksaan otomatis tidak melihat genangan pada foto."
            : "Laporan diterima. Foto belum dinilai otomatis.",
      );
      setLokasi("");
      setKeterangan("");
      setFoto(null);
      setPratinjau("");
      if (inputFoto.current) inputFoto.current.value = "";
    } catch {
      setError(
        "Koneksi bermasalah. Laporan mungkin belum terkirim, periksa sebelum mengirim ulang.",
      );
    } finally {
      setMengirim(false);
    }
  }

  // Banner: jangan tampilkan "Normal" kalau datanya memang belum ada
  const adaData = Boolean(data?.diperbarui);
  const warnaBanner = data && adaData ? WARNA[data.status] : "#4A5F75";
  let judul = "Memuat status...";
  let isi = "";
  if (data && adaData) {
    judul = data.status.toUpperCase();
    isi = `Air hulu ${data.tinggi_air} cm. ${data.pesan}`;
  } else if (data) {
    judul = "Belum ada data";
    isi = "Belum ada data sensor.";
  } else if (gagal) {
    judul = "Status tidak tersedia";
    isi = "Gagal mengambil status. Ikuti informasi dari petugas.";
  }

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <div
        className="px-5 py-3.5 text-white sm:px-8"
        style={{ backgroundColor: warnaBanner }}
        role="status"
      >
        <b className="text-xl">{judul}</b>
        <div className="text-sm">{isi}</div>
        {data && gagal && (
          <div className="mt-1 text-sm font-bold">
            Gagal memperbarui. Data di atas mungkin sudah lama.
          </div>
        )}
        {data?.diperbarui && (
          <div className="mt-1 text-xs opacity-80">
            Data terakhir:{" "}
            {new Date(data.diperbarui).toLocaleString("id-ID", {
              timeZone: "Asia/Jakarta",
            })}{" "}
            WIB
          </div>
        )}
      </div>

      <main className="mx-auto flex max-w-[480px] flex-col gap-3 p-5">
        <h1 className="text-[22px] font-bold">Lapor genangan</h1>

        <label
          htmlFor="foto"
          className="flex h-[150px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#6082A6] bg-white text-[#4A5F75] focus-within:ring-2 focus-within:ring-[#16324F]"
        >
          {pratinjau ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pratinjau}
              alt="Pratinjau foto laporan"
              className="h-full w-full object-contain"
            />
          ) : (
            "Ambil atau unggah foto"
          )}
          <input
            ref={inputFoto}
            id="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => pilihFoto(e.target.files?.[0] ?? null)}
            disabled={mengirim}
            className="sr-only"
          />
        </label>

        <label htmlFor="lok" className="text-sm text-[#4A5F75]">
          Lokasi
        </label>
        <input
          id="lok"
          value={lokasi}
          onChange={(e) => setLokasi(e.target.value)}
          maxLength={100}
          disabled={mengirim}
          placeholder="Contoh: Jl. Mawar, RT 03"
          className="h-11 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />

        <label htmlFor="ket" className="text-sm text-[#4A5F75]">
          Keterangan
        </label>
        <input
          id="ket"
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          maxLength={500}
          disabled={mengirim}
          placeholder="Tinggi genangan, kondisi sekitar"
          className="h-11 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />

        <button
          type="button"
          onClick={kirim}
          disabled={mengirim}
          className="h-[52px] rounded-xl bg-[#16324F] text-[17px] font-bold text-white hover:bg-[#1f4468] disabled:opacity-60"
        >
          {mengirim ? "Mengirim..." : "Kirim Laporan"}
        </button>

        {error && (
          <div className="text-sm text-[#B3261E]" role="alert">
            {error}
          </div>
        )}
        {sukses && (
          <div className="text-sm text-[#1B6B42]" role="status">
            {sukses}
          </div>
        )}
      </main>
    </div>
  );
}