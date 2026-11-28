"use client";

import { useState } from "react";
import Navbar from "@/components/navbar";

export default function Lapor() {
  const [lokasi, setLokasi] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [terkirim, setTerkirim] = useState(false);

  function kirim() {
    if (!lokasi.trim()) return;
    setTerkirim(true);
    setLokasi("");
    setKeterangan("");
  }

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <div className="bg-[#B3261E] px-5 py-3.5 text-white sm:px-8">
        <b className="text-xl">AWAS</b>
        <div className="text-sm">
          Air hulu 110 cm. Segera menuju titik evakuasi.
        </div>
      </div>

      <main className="mx-auto flex max-w-[480px] flex-col gap-3 p-5">
        <h1 className="text-[22px] font-bold">Lapor genangan</h1>

        <div className="flex h-[150px] items-center justify-center rounded-xl border-2 border-dashed border-[#6082A6] bg-white text-[#4A5F75]">
          Ambil atau unggah foto
        </div>

        <label htmlFor="lok" className="text-sm text-[#4A5F75]">
          Lokasi
        </label>
        <input
          id="lok"
          value={lokasi}
          onChange={(e) => setLokasi(e.target.value)}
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
          placeholder="Tinggi genangan, kondisi sekitar"
          className="h-11 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />

        <button
          onClick={kirim}
          className="h-[52px] rounded-xl bg-[#16324F] text-[17px] font-bold text-white hover:bg-[#1f4468]"
        >
          Kirim Laporan
        </button>

        {terkirim && (
          <div className="text-sm text-[#1B6B42]" role="status">
            Laporan diterima, sedang diperiksa.
          </div>
        )}
      </main>
    </div>
  );
}
