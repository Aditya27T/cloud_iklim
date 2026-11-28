import Navbar from "@/components/navbar";

const stats = [
  { label: "Tinggi air", value: "110 cm" },
  { label: "Laju kenaikan", value: "+22 cm/mnt" },
  { label: "Hujan hulu", value: "Ya" },
  { label: "Validasi foto warga", value: "Sesuai" },
];

const reports = [
  {
    place: "Jl. Mawar, RT 03",
    desc: "Genangan sekitar 30 cm, 14.01",
    ai: "AI: genangan terlihat",
  },
  {
    place: "Tepi sungai, RT 01",
    desc: "Air mulai masuk halaman, 14.02",
    ai: "AI: genangan terlihat",
  },
];

export default function Dashboard() {
  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <main className="flex flex-col gap-5 px-5 py-6 sm:px-8">
        {/* Status */}
        <section className="rounded-2xl bg-[#B3261E] px-7 py-6 text-white">
          <div className="text-sm tracking-[2px]">STATUS SAAT INI</div>
          <div className="text-5xl font-extrabold">AWAS</div>
          <p className="text-lg">
            Air hulu 110 cm dan naik cepat. Segera menuju titik evakuasi.
          </p>
        </section>

        {/* Kartu statistik */}
        <section className="flex flex-wrap gap-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="min-w-[200px] flex-1 rounded-2xl bg-white p-5"
            >
              <div className="text-sm text-[#4A5F75]">{s.label}</div>
              <div className="text-4xl font-bold">{s.value}</div>
            </div>
          ))}
        </section>

        <section className="flex flex-wrap gap-5">
          {/* Grafik */}
          <div className="min-w-[340px] flex-[2] rounded-2xl bg-white p-5">
            <b>Tinggi muka air hulu (cm)</b>
            <svg
              viewBox="0 0 600 220"
              className="mt-2 w-full"
              role="img"
              aria-label="Grafik tinggi air naik dari 40 ke 122 cm"
            >
              <line x1="30" y1="88" x2="590" y2="88" stroke="#B45309" strokeDasharray="6" />
              <text x="34" y="82" fontSize="12" fill="#92400E">Waspada 80 cm</text>
              <line x1="30" y1="53" x2="590" y2="53" stroke="#B3261E" strokeDasharray="6" />
              <text x="34" y="47" fontSize="12" fill="#B3261E">Awas 105 cm</text>
              <polyline
                points="60,144 190,113 320,77 450,46 570,29"
                fill="none"
                stroke="#16324F"
                strokeWidth="3"
              />
              <g fill="#16324F">
                <circle cx="60" cy="144" r="5" />
                <circle cx="190" cy="113" r="5" />
                <circle cx="320" cy="77" r="5" />
                <circle cx="450" cy="46" r="5" />
                <circle cx="570" cy="29" r="5" />
              </g>
              <g fontSize="12" fill="#4A5F75" textAnchor="middle">
                <text x="60" y="214">14.00</text>
                <text x="190" y="214">14.01</text>
                <text x="320" y="214">14.02</text>
                <text x="450" y="214">14.03</text>
                <text x="570" y="214">14.04</text>
              </g>
            </svg>
          </div>

          {/* Laporan warga */}
          <div className="flex min-w-[300px] flex-1 flex-col gap-4 rounded-2xl bg-white p-5">
            <b>Laporan warga terbaru</b>
            {reports.map((r) => (
              <div key={r.place} className="flex gap-3">
                <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[10px] bg-[#C3D0DD] text-xs">
                  Foto
                </div>
                <div>
                  <b>{r.place}</b>
                  <div className="text-sm text-[#4A5F75]">{r.desc}</div>
                  <div className="text-[13px] text-[#1B6B42]">{r.ai}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
