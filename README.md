# SiagaIklim Cloud

Web peringatan banjir untuk memantau tinggi air dan menerima laporan warga.

## Halaman
- `/` : dashboard petugas (status, grafik, laporan warga)
- `/lapor` : form laporan warga beserta foto
- `/simulator` : simulasi data sensor untuk demo

## Teknologi
- Next.js (tampilan dan API Routes)
- Supabase (database PostgreSQL dan penyimpanan foto)
- Gemini API (penilaian foto dan pesan peringatan)
- MQTT (jalur data sensor melalui skrip bridge)

## Aturan Status
- Tinggi air 105 cm atau lebih: **Awas**
- Tinggi air 80 cm atau lebih: **Waspada**
- Selain itu: **Normal**
- Kenaikan lebih dari 20 cm per menit menaikkan satu level, jika air sudah 60 cm atau lebih.

## Cara Menjalankan (Windows, Node.js 20.9+)
```
git clone https://github.com/nisajs/cloud_iklim.git
cd cloud_iklim
npm install
copy .env.example .env.local
```
Isi `.env.local`:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SENSOR_API_KEY`
- `SIMULATOR_PIN` (minimal 6 karakter)

Jika memakai project Supabase baru, jalankan `supabase/schema.sql` di SQL Editor.
Lalu:
```
npm run dev
```
Buka http://localhost:3000

**Jangan pernah meng-upload `.env.local` ke GitHub.**

## Status Pengembangan
- Dashboard sudah menampilkan data sensor dan laporan berfoto di lingkungan lokal.
- Pembaruan dashboard masih mengambil data berkala (belum Supabase Realtime).
- Gemini dan MQTT: kode sudah ada, belum diuji dengan layanan asli.
- Deployment belum dilakukan.

Detail backend: lihat [PANDUAN-BACKEND.md](PANDUAN-BACKEND.md)