# SiagaIklim Cloud

Web peringatan banjir untuk memantau tinggi air dan menerima laporan warga.

## Halaman
- `/` : dashboard petugas (status, grafik, laporan warga)
- `/lapor` : form laporan warga beserta foto
- `/simulator` : simulasi data sensor untuk demo

## Teknologi
- Next.js (tampilan dan API Routes)
- PostgreSQL (database). Foto disimpan di folder `uploads/` pada komputer server
- Gemini API (penilaian foto dan pesan peringatan)
- MQTT (jalur data sensor melalui skrip bridge)

## Aturan Status
- Tinggi air 105 cm atau lebih: **Awas**
- Tinggi air 80 cm atau lebih: **Waspada**
- Selain itu: **Normal**
- Kenaikan lebih dari 20 cm per menit menaikkan satu level, jika air sudah 60 cm atau lebih.

## Cara Menjalankan (Windows, Node.js 20.9+)
```
git clone -b postgresql https://github.com/nisajs/cloud_iklim.git
cd cloud_iklim
npm install
copy .env.example .env.local
```
Isi `.env.local`:
- `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`
- `SENSOR_API_KEY`
- `SIMULATOR_PIN` (minimal 6 karakter)

Buat database `cloud_iklim` di pgAdmin, lalu jalankan `postgres/schema.sql` lewat Query Tool.
Lalu:
```
npm run dev
```
Buka http://localhost:3000

**Jangan pernah meng-upload `.env.local` ke GitHub.**

## Status Pengembangan
- Dashboard sudah menampilkan data sensor dan laporan berfoto di lingkungan lokal.
- Pembaruan dashboard masih mengambil data berkala (sekitar tiap 3 detik).
- Gemini dan MQTT: kode sudah ada, belum diuji dengan layanan asli.
- Deployment belum dilakukan.

Panduan database: lihat [PANDUAN-POSTGRESQL.md](PANDUAN-POSTGRESQL.md)
