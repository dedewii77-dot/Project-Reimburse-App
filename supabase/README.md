# Supabase untuk MyReimburse

File di sini **belum diterapkan** ke database mana pun.

1. Tinjau `migrations/20261217000000_init_myreimburse.sql`.
2. Terapkan ke project Supabase (SQL editor, atau `supabase db push`).
3. Buat akun lewat Auth. Profil dibuat otomatis dengan peran `karyawan`. Ubah peran dan atasan lewat SQL:

   ```sql
   update public.profil set peran = 'finance' where email = '...';
   update public.profil set atasan_id = (select id from public.profil where email = '...') where email = '...';
   ```
4. Isi `.env.local` dari `.env.example` (URL dan publishable key project).

Tanpa variabel Supabase, aplikasi berjalan di mode demo dengan data fiktif.
