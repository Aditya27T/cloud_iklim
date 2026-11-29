-- SiagaIklim - skema untuk PostgreSQL biasa
-- Cara pakai: pgAdmin > klik database "cloud_iklim" > Query Tool > tempel > Execute (F5)
-- Aman dijalankan berulang kali (tidak menghapus data).

create table if not exists sensor_log (
  id           integer generated always as identity primary key,
  tinggi_air   numeric not null check (tinggi_air >= 0),      -- cm
  status_hujan boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists status_log (
  id            integer generated always as identity primary key,
  status        text not null check (status in ('Normal', 'Waspada', 'Awas')),
  tinggi_air    numeric not null,                              -- cm
  laju_kenaikan numeric not null default 0,                    -- cm per menit
  status_hujan  boolean not null default false,
  validasi_foto text not null default 'Belum ada',
  alasan        text,
  pesan         text,
  created_at    timestamptz not null default now()
);

create table if not exists laporan_warga (
  id                integer generated always as identity primary key,
  lokasi            text not null,
  keterangan        text,
  foto_url          text,
  foto_path         text,
  hasil_gemini      text,
  genangan_terlihat boolean,
  created_at        timestamptz not null default now()
);

create index if not exists sensor_log_created_idx    on sensor_log (created_at desc);
create index if not exists status_log_created_idx    on status_log (created_at desc);
create index if not exists laporan_warga_created_idx on laporan_warga (created_at desc);
