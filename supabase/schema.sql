-- =====================================================================
-- SiagaIklim Cloud - skema database (Supabase)
-- Cara pakai: Supabase Dashboard > SQL Editor > New query > tempel > Run
-- Aman dijalankan berulang kali.
-- =====================================================================

-- 1) Data mentah dari sensor / simulator
create table if not exists sensor_log (
  id           bigint generated always as identity primary key,
  tinggi_air   numeric not null check (tinggi_air >= 0),      -- cm
  status_hujan boolean not null default false,
  created_at   timestamptz not null default now()
);

-- 2) Hasil penilaian status (yang ditampilkan di dashboard)
create table if not exists status_log (
  id            bigint generated always as identity primary key,
  status        text not null check (status in ('Normal', 'Waspada', 'Awas')),
  tinggi_air    numeric not null,                              -- cm
  laju_kenaikan numeric not null default 0,                    -- cm per menit
  status_hujan  boolean not null default false,
  validasi_foto text not null default 'Belum ada',             -- Belum ada / Sesuai / Tidak sesuai
  pesan         text,
  created_at    timestamptz not null default now()
);

-- 3) Laporan warga
create table if not exists laporan_warga (
  id                bigint generated always as identity primary key,
  lokasi            text not null,
  keterangan        text,
  foto_url          text,
  hasil_gemini      text,
  genangan_terlihat boolean,
  created_at        timestamptz not null default now()
);

-- Kolom tambahan (aman untuk database yang sudah dibuat dengan versi sebelumnya)
alter table status_log    add column if not exists alasan    text;
alter table laporan_warga add column if not exists foto_path text;

create index if not exists sensor_log_created_idx    on sensor_log (created_at desc);
create index if not exists status_log_created_idx    on status_log (created_at desc);
create index if not exists laporan_warga_created_idx on laporan_warga (created_at desc);

-- 4) Keamanan: tabel dikunci. Backend (service role key) bisa baca-tulis,
--    browser (anon key) hanya boleh MEMBACA, dibutuhkan untuk Realtime.
alter table sensor_log    enable row level security;
alter table status_log    enable row level security;
alter table laporan_warga enable row level security;

drop policy if exists "baca publik sensor_log"    on sensor_log;
drop policy if exists "baca publik status_log"    on status_log;
drop policy if exists "baca publik laporan_warga" on laporan_warga;
create policy "baca publik sensor_log"    on sensor_log    for select to anon using (true);
create policy "baca publik status_log"    on status_log    for select to anon using (true);
create policy "baca publik laporan_warga" on laporan_warga for select to anon using (true);

-- Izin akses Data API. Project Supabase baru TIDAK memberikannya otomatis.
-- Tanpa ini muncul error "permission denied" (42501).
grant usage on schema public to anon, service_role;
revoke all on sensor_log, status_log, laporan_warga from anon, authenticated;
grant select on sensor_log, status_log, laporan_warga to anon;
grant select, insert, update, delete on sensor_log, status_log, laporan_warga to service_role;

-- 5) Aktifkan Realtime 
do $$
begin
  begin alter publication supabase_realtime add table sensor_log;    exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table status_log;    exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table laporan_warga; exception when duplicate_object then null; end;
end $$;

-- 6) Bucket penyimpanan foto laporan (publik untuk dibaca, maks 4 MB, hanya gambar)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('laporan', 'laporan', true, 4194304, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
