# Backend SiagaIklim Cloud

Alur: **Simulator (MQTT) → HiveMQ → `npm run bridge` → `/api/sensor` → Supabase → Dashboard**
Foto warga: **`/lapor` → `/api/laporan` → Storage + Gemini → Supabase → Dashboard**

## 1. Bagian program

| File | Fungsi |
|---|---|
| `app/api/sensor/route.ts` | `POST` terima data sensor, hitung status, simpan, lalu minta pesan Gemini |
| `app/api/status/route.ts` | `GET` status terbaru + 30 titik grafik |
| `app/api/laporan/route.ts` | `POST` laporan + foto, penilaian Gemini; `GET` 20 laporan terbaru |
| `app/api/reset/route.ts` | `POST` hapus data demo beserta foto |
| `lib/status.ts` | Aturan status, laju kenaikan, alasan, pesan bawaan, validasi foto |
| `lib/input.ts` | Pemeriksaan data sensor dan jenis file gambar |
| `lib/gemini.ts` | Menilai foto dan menulis pesan (jika gagal, sistem tetap jalan) |
| `lib/validasi.ts` | Mengambil laporan 30 menit terakhir untuk validasi ganda |
| `lib/supabase.ts` | Koneksi Supabase khusus server |
| `lib/auth.ts` | Pengaman header `x-api-key` |
| `scripts/bridge-mqtt.mjs` | Meneruskan pesan MQTT ke `/api/sensor` |
| `scripts/payload.mjs` | Penerjemah format pesan simulator |
| `scripts/uji-mqtt.mjs` | Pengganti sementara simulator (kirim banjir lewat MQTT) |
| `scripts/kirim.mjs` | Alat uji tanpa MQTT |
| `scripts/env.mjs` | Membaca `.env.local` untuk skrip |
| `supabase/schema.sql` | Tabel, keamanan, Realtime, bucket foto |

## 2. Pemasangan

1. Cadangkan projekmu. Salin isi folder `cloud_iklim` ke folder projek. Jika `package.json`
   di laptop sudah kamu ubah, jangan ditimpa: tambahkan saja dependency `mqtt`,
   `@supabase/supabase-js`, dan script `"bridge"`.
2. Supabase > SQL Editor: jalankan seluruh `supabase/schema.sql` (**jalankan lagi** walaupun
   versi lama sudah pernah dijalankan, karena ada kolom baru).
3. Salin `.env.example` menjadi `.env.local`, lalu isi. Jika `.env.local` sudah ada,
   cukup tambahkan baris yang baru.
4. `npm install`, lalu `npm run dev`.

## 3. Pengujian

**Tanpa MQTT** (terminal kedua):

    node scripts/kirim.mjs reset
    node scripts/kirim.mjs banjir
    node scripts/kirim.mjs status

Urutan yang benar: Normal, Waspada, Awas, Awas, Awas.
Lakukan reset sebelum mengulang.

**Laporan foto** (Windows pakai `curl.exe`; siapkan file `genangan.jpg`):

    curl.exe -F "lokasi=Jembatan RT 02" -F "keterangan=Air masuk jalan" -F "foto=@genangan.jpg" http://localhost:3000/api/laporan

**Dengan MQTT** (isi variabel `MQTT_*` dulu):

- Terminal 1: `npm run dev`
- Terminal 2: `npm run bridge` (tunggu "Mendengarkan topic")
- Terminal 3: `node scripts/uji-mqtt.mjs`, atau jalankan simulator rekan

## 4. Kesepakatan dengan pembuat simulator

- Broker, port, username, password, dan nama topic harus sama.
- Format pesan (JSON): `{"tinggi_air": 88, "status_hujan": true}`
  Juga diterima: `tinggi_air_cm` / `tinggi`, `hujan`, atau angka saja (`88`).
- Jangan kirim dengan opsi **retain** (diabaikan bridge).
- Waktu dan status dari simulator tidak dipakai; keduanya ditentukan server.
- Simulator **tidak** memerlukan `SENSOR_API_KEY`; hanya bridge yang memerlukannya.
- Pakai broker dengan username/password. Di broker publik, siapa pun yang tahu topic
  bisa mengirim data palsu.
- Jalankan **satu** bridge saja, supaya data tidak tercatat ganda.
- Perintah reset tidak lewat MQTT. Pakai `node scripts/kirim.mjs reset`.

## 5. Kontrak API untuk frontend

| Endpoint | Kirim | Hasil |
|---|---|---|
| `GET /api/status` | - | `status, tinggi_air, laju_kenaikan, hujan_hulu, validasi_foto, alasan, pesan, diperbarui, grafik[{waktu, cm}]` |
| `GET /api/laporan` | - | `laporan[{id, lokasi, keterangan, foto_url, genangan_terlihat, hasil_gemini, created_at}]` |
| `POST /api/laporan` | FormData: `foto`, `lokasi`, `keterangan` | 201 data laporan. Error: `{error}` dengan kode 400/413/415/429/500 |
| `POST /api/sensor` | JSON + header `x-api-key` | status hasil hitungan |
| `POST /api/reset` | header `x-api-key` | `{ok: true}` |

`genangan_terlihat = null` berarti foto belum/tidak berhasil dinilai.
Jangan menaruh `SENSOR_API_KEY` di kode browser. Kalau halaman web butuh tombol reset,
buat dulu pengaman terpisah (PIN yang dicek server).

### Realtime
Di frontend pakai **anon / publishable key** (bukan service role), lewat
`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Setiap ada perubahan, ambil ulang data dari API:

```ts
const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
const kanal = sb
  .channel("dashboard")
  .on("postgres_changes", { event: "*", schema: "public", table: "status_log" }, muatStatus)
  .on("postgres_changes", { event: "*", schema: "public", table: "laporan_warga" }, muatLaporan)
  .subscribe();
// saat komponen ditutup: sb.removeChannel(kanal)
```

Pakai `event: "*"` karena pesan Gemini dan validasi foto datang sebagai UPDATE.
Setelah reset, muat ulang halaman.

## 6. Deploy ke Vercel

Isi di Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SENSOR_API_KEY`
(bukan nilai contoh), `GEMINI_API_KEY`, `GEMINI_MODEL`, dan dua variabel `NEXT_PUBLIC_*`
jika frontend memakai Realtime. Bridge **tidak** berjalan di Vercel: jalankan di laptop
dengan `BACKEND_URL=https://alamat-projekmu.vercel.app`. Pastikan `SENSOR_API_KEY` di
laptop sama dengan di Vercel. Untuk uji ke Vercel dengan `kirim.mjs`, set `BASE_URL`.

## 7. Aturan dan batasan

- >= 105 cm Awas, >= 80 cm Waspada. Naik > 20 cm/menit menaikkan satu level
  jika air sudah >= 60 cm.
- Laju dibandingkan dengan bacaan tertua dalam 60 detik terakhir.
- Status bisa turun lagi saat kenaikan berhenti (misal di 88 cm: Awas menjadi Waspada)
  atau saat air tepat di sekitar batas. Belum ada penahan status.
- Status hanya diperbarui saat ada data masuk. Jika sensor mati, dashboard menampilkan
  data terakhir; sebaiknya frontend memberi tanda jika `diperbarui` sudah lama.
- Validasi foto: **Sesuai** jika foto dan sensor sejalan (ada genangan saat Waspada/Awas,
  atau tidak ada genangan saat Normal). Cukup satu foto bergenangan untuk dianggap ada.
  Lokasi foto tidak dicocokkan dengan lokasi sensor, dan keaslian/waktu foto tidak diperiksa.
- Batas 10 laporan per menit adalah rem sederhana, bukan perlindungan penuh dari spam.
- Foto dan laporan dapat dilihat publik. Jangan unggah foto berisi data pribadi.

## 8. Kalau ada error

| Pesan | Solusi |
|---|---|
| `401 API key salah` | Samakan `SENSOR_API_KEY`; restart `npm run dev` dan bridge |
| `503 SENSOR_API_KEY belum diatur` | Isi kunci (bukan nilai contoh) di Vercel, lalu redeploy |
| `500 Gagal ...` | Lihat log server. Sering karena SQL belum dijalankan ulang atau key Supabase salah |
| `Gemini gagal: 404/429` | Cek `GEMINI_MODEL` (alternatif: `gemini-3.5-flash-lite`) atau kuota |
| `MQTT error` | Cek URL (`mqtts://...:8883`), username, password |
| `Format pesan tidak dikenali` | Sesuaikan `scripts/payload.mjs` |
