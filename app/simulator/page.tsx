"use client";

import { useState } from "react";
import Navbar from "@/components/navbar";

function getStatus(cm: number) {
  if (cm >= 105) return { label: "AWAS", color: "text-[#B3261E]" };
  if (cm >= 80) return { label: "WASPADA", color: "text-[#92400E]" };
  if (cm >= 60) return { label: "Mendekati WASPADA", color: "text-[#92400E]" };
  return { label: "AMAN", color: "text-[#1B6B42]" };
}

export default function Simulator() {
  const [level, setLevel] = useState(62);
  const [hujan, setHujan] = useState(true);
  const status = getStatus(level);

  function simulasi() {
    setLevel(40);
    let current = 40;
    const timer = setInterval(() => {
      current += 6;
      if (current >= 122) {
        current = 122;
        clearInterval(timer);
      }
      setLevel(current);
    }, 300);
  }

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <main className="mx-auto flex max-w-[480px] flex-col gap-4 p-5">
        <h1 className="text-lg font-bold">Panel Simulator</h1>

        <div className="rounded-2xl bg-white p-5 text-center">
          <div className="text-sm text-[#4A5F75]">Tinggi air saat ini</div>
          <div className="text-[56px] font-extrabold">{level} cm</div>
          <div className={`font-bold ${status.color}`}>{status.label}</div>
        </div>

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
          className="h-11"
        />

        <label className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            checked={hujan}
            onChange={(e) => setHujan(e.target.checked)}
            className="h-[22px] w-[22px]"
          />
          Hujan di hulu
        </label>

        <button
          onClick={simulasi}
          className="h-[52px] rounded-xl bg-[#B3261E] text-[17px] font-bold text-white hover:bg-[#9a1f19]"
        >
          Simulasikan Banjir (40 ke 122 cm)
        </button>

        <button
          onClick={() => setLevel(62)}
          className="h-[52px] rounded-xl border-2 border-[#16324F] bg-white text-[17px] font-bold text-[#16324F] hover:bg-[#F4F6F8]"
        >
          Reset
        </button>

        <p className="text-[13px] text-[#4A5F75]">
          Halaman khusus demo, tidak untuk warga.
        </p>
      </main>
    </div>
  );
}