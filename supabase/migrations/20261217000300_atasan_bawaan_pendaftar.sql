-- Pendaftar baru: bila di sistem ada TEPAT SATU akun berperan atasan, jadikan atasan bawaan
-- (kantor kecil). Bila tidak, atasan dikosongkan dan diatur admin. Peran selalu 'karyawan'.
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  atasan uuid;
begin
  select (array_agg(id))[1] into atasan from public.profil where peran = 'atasan'
  having count(*) = 1;
  insert into public.profil (id, nama, email, atasan_id)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nama'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    atasan
  );
  return new;
end
$$;
