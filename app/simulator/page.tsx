"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/navbar";

const URUTAN_BANJIR = [40, 62, 88, 110, 122]; // cm
const JEDA_MS = 4000;

const WARNA = {
  Awas: "text-[#B3261E]",
  Waspada: "text-[#92400E]",
  Normal: "text-[#1B6B42]",
};

type Hasil = { tinggi_air: number; status: keyof typeof WARNA; alasan: string };

export default function Simulator() {
  const [level, setLevel] = useState(62);
  const [hujan, setHujan] = useState(true);
  const [pin, setPin] = useState("");
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const aktif = useRef(true);

  // Hentikan simulasi kalau halaman ditinggalkan
  useEffect(() => {
    aktif.current = true;
    return () => {
      aktif.current = false;
    };
  }, []);

  async function panggil(isi: Record<string, unknown>) {
    const res = await fetch("/api/simulator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, ...isi }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      throw new Error(data?.error ?? `Gagal (kode ${res.status})`);
    }
    return data;
  }

  /** Menjalankan satu aksi sambil mengunci tombol dan menangkap error. */
  async function jalankan(aksi: () => Promise<void>) {
    if (!pin) return setError("Isi PIN simulator dulu.");
    setSibuk(true);
    setError("");
    setInfo("");
    try {
      await aksi();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Koneksi bermasalah");
    } finally {
      setSibuk(false);
    }
  }

  async function kirimTinggi(cm: number) {
    const data: Hasil = await panggil({
      aksi: "kirim",
      tinggi_air: cm,
      status_hujan: hujan,
    });
    setLevel(cm);
    setHasil(data);
  }

  const simulasi = () =>
    jalankan(async () => {
      for (const [i, cm] of URUTAN_BANJIR.entries()) {
        if (!aktif.current) return;
        await kirimTinggi(cm);
        setInfo(`Terkirim ${i + 1} dari ${URUTAN_BANJIR.length}`);
        if (i < URUTAN_BANJIR.length - 1) {
          await new Promise((r) => setTimeout(r, JEDA_MS));
        }
      }
      setInfo("Simulasi selesai.");
    });

  const kirimManual = () =>
    jalankan(async () => {
      await kirimTinggi(level);
      setInfo("Data terkirim.");
    });

  function reset() {
    if (!window.confirm("Hapus SEMUA data sensor, status, dan laporan warga?")) return;
    jalankan(async () => {
      await panggil({ aksi: "reset" });
      setHasil(null);
      setLevel(62);
      setInfo("Data demo sudah dihapus.");
    });
  }

  // Status berasal dari backend, bukan dihitung di browser
  const sudahDikirim = hasil?.tinggi_air === level;

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <main className="mx-auto flex max-w-[480px] flex-col gap-4 p-5">
        <h1 className="text-lg font-bold">Panel Simulator</h1>

        <div className="rounded-2xl bg-white p-5 text-center" role="status">
          <div className="text-sm text-[#4A5F75]">Tinggi air simulasi</div>
          <div className="text-[56px] font-extrabold">{level} cm</div>
          {sudahDikirim ? (
            <>
              <div className={`font-bold ${WARNA[hasil.status]}`}>
                {hasil.status.toUpperCase()}
              </div>
              <div className="text-sm text-[#4A5F75]">{hasil.alasan}</div>
            </>
          ) : (
            <div className="font-bold text-[#4A5F75]">Belum dikirim</div>
          )}
        </div>

        <label htmlFor="pin" className="text-sm text-[#4A5F75]">
          PIN simulator
        </label>
        <input
          id="pin"
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          autoComplete="off"
          className="h-11 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />

        <label htmlFor="s" className="text-sm text-[#4A5F75]">
          Atur tinggi air manual
        </label>
        <input
          id="s"
          type="range"
          min={0}
          max={130}
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          disabled={sibuk}
          className="h-11"
        />

        <label className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            checked={hujan}
            onChange={(e) => setHujan(e.target.checked)}
            disabled={sibuk}
            className="h-[22px] w-[22px]"
          />
          Hujan di hulu
        </label>

        <button
          type="button"
          onClick={kirimManual}
          disabled={sibuk}
          className="h-[52px] rounded-xl bg-[#16324F] text-[17px] font-bold text-white hover:bg-[#1f4468] disabled:opacity-60"
        >
          Kirim Nilai Manual
        </button>

        <button
          type="button"
          onClick={simulasi}
          disabled={sibuk}
          className="h-[52px] rounded-xl bg-[#B3261E] text-[17px] font-bold text-white hover:bg-[#9a1f19] disabled:opacity-60"
        >
          Simulasikan Banjir (40 ke 122 cm)
        </button>

        <button
          type="button"
          onClick={reset}
          disabled={sibuk}
          className="h-[52px] rounded-xl border-2 border-[#16324F] bg-white text-[17px] font-bold text-[#16324F] hover:bg-[#F4F6F8] disabled:opacity-60"
        >
          Reset
        </button>

        {info && <div className="text-sm text-[#1B6B42]">{info}</div>}
        {error && (
          <div className="text-sm text-[#B3261E]" role="alert">
            {error}
          </div>
        )}

        <p className="text-[13px] text-[#4A5F75]">
          Halaman khusus demo, tidak untuk warga.
        </p>
      </main>
    </div>
  );
}