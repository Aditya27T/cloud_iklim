# Backend dengan PostgreSQL

| Sebelumnya (Supabase) | Sekarang |
|---|---|
| lib/supabase.ts | lib/db.ts (library `pg`) |
| Supabase Storage | folder `uploads/`, ditampilkan lewat `/api/foto/<nama>` |
| supabase/schema.sql | postgres/schema.sql |

Tampilan frontend tidak berubah.

## Pemasangan
1. pgAdmin: klik kanan **Databases > Create > Database**, nama `cloud_iklim`, **Save**.
2. Klik database `cloud_iklim` > **Tools > Query Tool**, tempel `postgres/schema.sql`, tekan **F5**.
3. Di `.env.local` ganti dua baris SUPABASE_ dengan PGHOST, PGPORT, PGUSER,
   PGPASSWORD, PGDATABASE (lihat `.env.example`). Baris lain tetap.
4. `npm install pg`, `npm install -D @types/pg`, `npm uninstall @supabase/supabase-js`
5. Hapus `lib/supabase.ts` (sudah tidak dipakai).
6. `npm run dev`

## Batasan versi lokal
- Database dan foto hanya ada di komputer yang menjalankan server, bukan cloud.
- Tiap anggota tim yang memasang PostgreSQL sendiri punya data sendiri.
- Aplikasi di Vercel tidak bisa memakai `localhost`. Untuk online perlu PostgreSQL
  di cloud (isi `DATABASE_URL`) dan penyimpanan foto cloud, karena folder
  `uploads/` tidak tersimpan permanen di Vercel.
- Data lama di Supabase tidak ikut dipindahkan.
- Dokumen `PANDUAN-BACKEND.md` menjelaskan versi Supabase.
