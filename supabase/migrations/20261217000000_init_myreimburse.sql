-- MyReimburse: skema awal (MVP) dengan Row Level Security sejak awal.
-- Model data mengikuti PRD "Reimburse Kantor (Opsi D)" bagian 5.4:
--   Karyawan -> profil, Klaim -> klaim, Lampiran -> lampiran, Riwayat status -> riwayat_status
--   (+ kategori, agar batas kebijakan tersimpan terpisah dari klaim).
-- Semua perubahan status/penulisan klaim lewat fungsi RPC (security definer) yang
-- menegakkan alur: Diajukan -> Disetujui atasan -> Dibayar, cabang Perlu perbaikan / Ditolak.
-- Diterapkan ke project Supabase pada 2026-12-17 (atas persetujuan pemilik).

-- ---------------------------------------------------------------- tipe
create type public.peran_t as enum ('karyawan', 'atasan', 'finance');
create type public.status_klaim_t as enum
  ('diajukan', 'disetujui_atasan', 'dibayar', 'perlu_perbaikan', 'ditolak');

-- ---------------------------------------------------------------- tabel
create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(btrim(nama)) > 0),
  email text not null,
  peran public.peran_t not null default 'karyawan',
  atasan_id uuid references public.profil (id) on delete set null,
  dibuat_pada timestamptz not null default now(),
  constraint profil_bukan_atasan_diri check (atasan_id is distinct from id)
);
create index profil_atasan_idx on public.profil (atasan_id);

create table public.kategori (
  kode text primary key,
  nama text not null,
  batas_nominal numeric(14, 0) not null check (batas_nominal >= 0), -- ASUMSI, PRD 5.3
  aktif boolean not null default true
);

create table public.nomor_klaim_counter (
  tahun int primary key,
  terakhir int not null
);

create table public.klaim (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique default '',
  pengaju_id uuid not null references public.profil (id),
  tanggal_pengeluaran date not null,
  kategori_kode text not null references public.kategori (kode),
  nominal numeric(14, 0) not null check (nominal > 0),
  tujuan text not null check (char_length(btrim(tujuan)) between 3 and 500),
  status public.status_klaim_t not null default 'diajukan',
  diajukan_pada timestamptz not null default now(),
  dibayar_pada timestamptz
);
create index klaim_pengaju_idx on public.klaim (pengaju_id);
create index klaim_status_idx on public.klaim (status);

create table public.lampiran (
  id uuid primary key default gen_random_uuid(),
  klaim_id uuid not null references public.klaim (id) on delete cascade,
  path text not null,
  nama_berkas text not null,
  tipe text not null,
  ukuran bigint not null check (ukuran > 0),
  dibuat_pada timestamptz not null default now()
);
create index lampiran_klaim_idx on public.lampiran (klaim_id);

create table public.riwayat_status (
  id uuid primary key default gen_random_uuid(),
  klaim_id uuid not null references public.klaim (id) on delete cascade,
  status public.status_klaim_t not null,
  oleh_id uuid not null references public.profil (id),
  oleh_nama text not null, -- salinan nama saat aksi (jejak audit; pengaju tidak selalu boleh membaca profil finance)
  pada timestamptz not null default now(),
  alasan text
);
create index riwayat_klaim_idx on public.riwayat_status (klaim_id, pada);

-- ---------------------------------------------------------------- data acuan
-- Batas per kategori = ASUMSI. Pemilik kebijakan perlu mengonfirmasi.
insert into public.kategori (kode, nama, batas_nominal) values
  ('transport', 'Transportasi', 1500000),
  ('perjalanan_dinas', 'Perjalanan dinas', 6000000),
  ('akomodasi', 'Akomodasi', 5000000),
  ('konsumsi', 'Konsumsi dan rapat', 1000000),
  ('alat_tulis', 'Alat tulis dan perlengkapan', 1000000),
  ('pelatihan', 'Pelatihan dan seminar', 5000000),
  ('lainnya', 'Lainnya', 1000000)
on conflict (kode) do nothing;

-- ---------------------------------------------------------------- fungsi bantu
create function public.peran_saya()
returns public.peran_t
language sql stable security definer set search_path = ''
as $$ select peran from public.profil where id = auth.uid() $$;

create function public.atasan_dari(p_profil uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$ select atasan_id from public.profil where id = p_profil $$;

-- p_klaim berupa teks agar aman dipakai pada path storage (cast uuid dijaga regex).
create function public.bisa_lihat_klaim(p_klaim text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when p_klaim ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
      exists (
        select 1
        from public.klaim k
        where k.id = p_klaim::uuid
          and (
            k.pengaju_id = auth.uid()
            or (select peran from public.profil where id = auth.uid()) = 'finance'
            or (select atasan_id from public.profil where id = k.pengaju_id) = auth.uid()
          )
      )
    else false
  end
$$;

-- profil baru otomatis saat akun Auth dibuat. Peran selalu 'karyawan'; ubah lewat dashboard/SQL admin.
create function public.buat_profil_baru()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profil (id, nama, email)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nama'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, '')
  );
  return new;
end
$$;

create trigger saat_akun_dibuat
  after insert on auth.users
  for each row execute function public.buat_profil_baru();

-- nomor klaim MRB-<tahun>-<urut>, urut mulai 1001 tiap tahun
create function public.set_nomor_klaim()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  t int := extract(year from now() at time zone 'Asia/Jakarta');
  n int;
begin
  insert into public.nomor_klaim_counter (tahun, terakhir) values (t, 1000)
  on conflict (tahun) do nothing;
  update public.nomor_klaim_counter set terakhir = terakhir + 1
  where tahun = t returning terakhir into n;
  new.nomor := 'MRB-' || t || '-' || lpad(n::text, 4, '0');
  return new;
end
$$;

create trigger klaim_nomor
  before insert on public.klaim
  for each row execute function public.set_nomor_klaim();

-- ---------------------------------------------------------------- RPC: buat klaim
-- Lampiran wajib (PRD 5.3): klaim tanpa lampiran ditolak di sini, bukan hanya di UI.
-- p_lampiran: [{"path": "<uid>/<klaim_id>/<berkas>", "nama": "...", "tipe": "...", "ukuran": 123}]
create function public.buat_klaim(
  p_id uuid,
  p_tanggal date,
  p_kategori text,
  p_nominal numeric,
  p_tujuan text,
  p_lampiran jsonb
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  l jsonb;
begin
  if uid is null or not exists (select 1 from public.profil where id = uid) then
    raise exception 'Anda belum masuk.' using errcode = '42501';
  end if;
  if p_lampiran is null or jsonb_typeof(p_lampiran) <> 'array' or jsonb_array_length(p_lampiran) = 0 then
    raise exception 'Lampiran bukti wajib diunggah.' using errcode = '23514';
  end if;
  if p_tanggal > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal pengeluaran tidak boleh di masa depan.' using errcode = '23514';
  end if;

  insert into public.klaim (id, pengaju_id, tanggal_pengeluaran, kategori_kode, nominal, tujuan)
  values (p_id, uid, p_tanggal, p_kategori, p_nominal, p_tujuan);

  for l in select * from jsonb_array_elements(p_lampiran) loop
    if (l ->> 'path') is null or (l ->> 'path') not like uid::text || '/' || p_id::text || '/%' then
      raise exception 'Path lampiran tidak valid.' using errcode = '42501';
    end if;
    insert into public.lampiran (klaim_id, path, nama_berkas, tipe, ukuran)
    values (p_id, l ->> 'path', l ->> 'nama', l ->> 'tipe', (l ->> 'ukuran')::bigint);
  end loop;

  insert into public.riwayat_status (klaim_id, status, oleh_id, oleh_nama)
  select p_id, 'diajukan', uid, nama from public.profil where id = uid;
  return p_id;
end
$$;

-- ---------------------------------------------------------------- RPC: ubah status
-- p_aksi: setujui | minta_perbaikan | tolak | bayar | ajukan_ulang
-- Cermin dari aksiTersedia() di src/lib/workflow.ts.
create function public.ubah_status_klaim(
  p_klaim uuid,
  p_aksi text,
  p_alasan text default null,
  p_tanggal_bayar date default null,
  p_lampiran jsonb default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  me public.profil;
  k public.klaim;
  baru public.status_klaim_t;
  l jsonb;
  waktu timestamptz := now();
begin
  select * into me from public.profil where id = uid;
  if not found then
    raise exception 'Anda belum masuk.' using errcode = '42501';
  end if;
  select * into k from public.klaim where id = p_klaim for update;
  if not found then
    raise exception 'Klaim tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_aksi in ('minta_perbaikan', 'tolak', 'ajukan_ulang') and nullif(btrim(coalesce(p_alasan, '')), '') is null then
    raise exception 'Alasan wajib diisi.' using errcode = '23514';
  end if;

  if p_aksi = 'setujui' then
    if k.status <> 'diajukan' or k.pengaju_id = uid or public.atasan_dari(k.pengaju_id) is distinct from uid then
      raise exception 'Tidak diizinkan menyetujui klaim ini.' using errcode = '42501';
    end if;
    baru := 'disetujui_atasan';
  elsif p_aksi in ('minta_perbaikan', 'tolak') then
    if k.pengaju_id = uid then
      raise exception 'Tidak boleh memproses klaim sendiri.' using errcode = '42501';
    end if;
    if not (
      (k.status = 'diajukan' and public.atasan_dari(k.pengaju_id) is not distinct from uid)
      or (k.status = 'disetujui_atasan' and me.peran = 'finance')
    ) then
      raise exception 'Tidak diizinkan memproses klaim ini.' using errcode = '42501';
    end if;
    baru := case p_aksi when 'tolak' then 'ditolak' else 'perlu_perbaikan' end;
  elsif p_aksi = 'bayar' then
    if me.peran <> 'finance' or k.status <> 'disetujui_atasan' or k.pengaju_id = uid then
      raise exception 'Tidak diizinkan menandai klaim ini dibayar.' using errcode = '42501';
    end if;
    if p_tanggal_bayar is null or p_tanggal_bayar > (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'Tanggal bayar wajib diisi dan tidak boleh di masa depan.' using errcode = '23514';
    end if;
    baru := 'dibayar';
    waktu := (p_tanggal_bayar::timestamp + interval '12 hours') at time zone 'Asia/Jakarta';
  elsif p_aksi = 'ajukan_ulang' then
    if k.pengaju_id <> uid or k.status <> 'perlu_perbaikan' then
      raise exception 'Tidak diizinkan mengajukan ulang klaim ini.' using errcode = '42501';
    end if;
    baru := 'diajukan';
    if p_lampiran is not null and jsonb_typeof(p_lampiran) = 'array' then
      for l in select * from jsonb_array_elements(p_lampiran) loop
        if (l ->> 'path') is null or (l ->> 'path') not like uid::text || '/' || p_klaim::text || '/%' then
          raise exception 'Path lampiran tidak valid.' using errcode = '42501';
        end if;
        insert into public.lampiran (klaim_id, path, nama_berkas, tipe, ukuran)
        values (p_klaim, l ->> 'path', l ->> 'nama', l ->> 'tipe', (l ->> 'ukuran')::bigint);
      end loop;
    end if;
  else
    raise exception 'Aksi tidak dikenal.' using errcode = '22023';
  end if;

  update public.klaim
  set status = baru,
      diajukan_pada = case when p_aksi = 'ajukan_ulang' then now() else diajukan_pada end,
      dibayar_pada = case when p_aksi = 'bayar' then waktu else dibayar_pada end
  where id = p_klaim;

  insert into public.riwayat_status (klaim_id, status, oleh_id, oleh_nama, pada, alasan)
  values (
    p_klaim, baru, uid, me.nama, waktu,
    case when p_aksi = 'bayar' then 'Tanggal bayar ' || p_tanggal_bayar::text else btrim(p_alasan) end
  );
end
$$;

-- ---------------------------------------------------------------- RLS
alter table public.profil enable row level security;
alter table public.kategori enable row level security;
alter table public.nomor_klaim_counter enable row level security;
alter table public.klaim enable row level security;
alter table public.lampiran enable row level security;
alter table public.riwayat_status enable row level security;

-- Cabut semua hak bawaan, lalu beri hanya yang perlu. Penulisan hanya lewat RPC.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profil, public.kategori, public.klaim, public.lampiran, public.riwayat_status
  to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.peran_saya(), public.atasan_dari(uuid), public.bisa_lihat_klaim(text),
  public.buat_klaim(uuid, date, text, numeric, text, jsonb),
  public.ubah_status_klaim(uuid, text, text, date, jsonb)
  to authenticated;

-- profil: diri sendiri, bawahan langsung, atasan sendiri; finance melihat semua
create policy profil_baca on public.profil for select to authenticated
  using (
    id = auth.uid()
    or atasan_id = auth.uid()
    or id = public.atasan_dari(auth.uid())
    or public.peran_saya() = 'finance'
  );

create policy kategori_baca on public.kategori for select to authenticated using (true);

-- klaim (PRD backlog #7): pengaju hanya melihat klaimnya, atasan melihat bawahan, finance semua
create policy klaim_baca on public.klaim for select to authenticated
  using (
    pengaju_id = auth.uid()
    or public.peran_saya() = 'finance'
    or public.atasan_dari(pengaju_id) = auth.uid()
  );

create policy lampiran_baca on public.lampiran for select to authenticated
  using (public.bisa_lihat_klaim(klaim_id::text));

create policy riwayat_baca on public.riwayat_status for select to authenticated
  using (public.bisa_lihat_klaim(klaim_id::text));

-- ---------------------------------------------------------------- Storage (bukti, data pribadi: UU 27/2022)
-- Bucket privat. Path: <pengaju_id>/<klaim_id>/<berkas>. Tidak ada kebijakan hapus/ubah:
-- masa simpan dan siapa yang boleh menghapus masih pertanyaan terbuka (PRD 5.6).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lampiran', 'lampiran', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

create policy lampiran_unggah on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lampiran'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy lampiran_unduh on storage.objects for select to authenticated
  using (
    bucket_id = 'lampiran'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.bisa_lihat_klaim((storage.foldername(name))[2])
    )
  );
