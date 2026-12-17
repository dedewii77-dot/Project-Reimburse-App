-- Perbaikan: waktu bayar tidak boleh mendahului waktu pengajuan (membuat median waktu cair negatif).
create or replace function public.ubah_status_klaim(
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
    -- hari ini: pakai waktu sekarang; hari lain: tengah hari WIB. Tidak boleh lebih awal dari saat diajukan.
    waktu := greatest(
      case
        when p_tanggal_bayar = (now() at time zone 'Asia/Jakarta')::date then now()
        else (p_tanggal_bayar::timestamp + interval '12 hours') at time zone 'Asia/Jakarta'
      end,
      k.diajukan_pada
    );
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
