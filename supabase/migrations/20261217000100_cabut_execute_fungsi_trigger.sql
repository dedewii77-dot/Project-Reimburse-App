-- Fungsi trigger tidak perlu dipanggil lewat API; hak EXECUTE dicabut dari semua peran klien.
revoke execute on function public.buat_profil_baru() from public, anon, authenticated;
revoke execute on function public.set_nomor_klaim() from public, anon, authenticated;
