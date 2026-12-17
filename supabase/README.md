# Supabase untuk MyReimburse

Migrasi sudah diterapkan ke project Supabase pada 2026-12-17.

1. Migrasi: `migrations/20261217000000_init_myreimburse.sql` dan `20261217000100_cabut_execute_fungsi_trigger.sql`.
2. Untuk database baru: terapkan berurutan (SQL editor, atau `supabase db push`).
3. Buat akun lewat Auth. Profil dibuat otomatis dengan peran `karyawan`. Ubah peran dan atasan lewat SQL:

   ```sql
   update public.profil set peran = 'finance' where email = '...';
   update public.profil set atasan_id = (select id from public.profil where email = '...') where email = '...';
   ```
4. Isi `.env.local` dari `.env.example` (URL dan publishable key project).

Tanpa variabel Supabase, aplikasi berjalan di mode demo dengan data fiktif.
