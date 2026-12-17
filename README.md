# MyReimburse

Aplikasi web reimbursement kantor: karyawan mengajukan dengan bukti, atasan menyetujui, finance membayar.
Mengikuti PRD "Reimburse Kantor (Opsi D)": alur inti, model data minimal (profil, klaim, lampiran, riwayat status), dan laporan metrik utama.

> Status: **pratinjau/MVP, belum dipublikasikan**. Angka kebijakan (SLA 2 hari kerja, tenggat 30 hari, batas kategori, batas persetujuan kedua) adalah **asumsi** dan ada di `src/lib/config.ts` (dan tabel `kategori` di migrasi).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:3000
```

Tanpa variabel Supabase, aplikasi berjalan di **mode demo**: data fiktif di memori server (hilang saat restart), login dengan memilih salah satu dari 4 akun demo (2 karyawan, 1 atasan, 1 finance).

Untuk memakai Supabase: salin `.env.example` ke `.env.local`, isi URL dan publishable key, lalu terapkan migrasi (lihat `supabase/README.md`).

```bash
npm run lint
npm run build
npm run test:sql   # uji migrasi + RLS + RPC di Postgres in-memory (PGlite)
```

## Isi

| Bagian | Lokasi |
| --- | --- |
| Landing page (hero memakai mockup dashboard) | `src/app/page.tsx` |
| Login dan pendaftaran mandiri (demo / email + kata sandi Supabase) | `src/app/masuk`, `src/app/daftar` |
| Dashboard: Beranda, Pengajuan, Persetujuan, Riwayat, Laporan, Profil, Bantuan | `src/app/(app)` |
| Aturan alur dan izin per peran | `src/lib/workflow.ts` (cermin dari fungsi SQL `ubah_status_klaim`) |
| Lapisan data (demo dan Supabase, antarmuka sama) | `src/lib/data` |
| Skema, RLS, RPC, storage | `supabase/migrations` |
| Aset brand dan skrip pembuatnya | `public/assets`, `design/source`, `scripts/build-assets.py` |

## Alur dan peran

Diajukan → Disetujui (atasan) → Dibayar (finance). Cabang: Perlu perbaikan (pengaju bisa ajukan ulang) dan Ditolak. Alasan wajib saat menolak atau meminta perbaikan. Lampiran wajib (ditegakkan di UI dan di fungsi SQL `buat_klaim`). Pengaju hanya melihat klaimnya, atasan melihat klaim bawahan langsung, finance melihat semua.

## Belum ada (sengaja di luar MVP / menunggu keputusan)

- Persetujuan tingkat kedua untuk nominal besar: baru ditandai di halaman detail, belum diwajibkan.
- Notifikasi email/chat (backlog #6): sekarang hanya penanda lonceng dan lencana antrian.
- Kalender hari libur untuk SLA (hari kerja = Senin sampai Jumat).
- Masa simpan bukti dan siapa boleh menghapus (PRD 5.6): belum ada kebijakan hapus di storage.
- Pengelolaan pengguna (peran, atasan) lewat UI: sekarang lewat SQL.

## Pendaftaran mandiri

Halaman `/daftar` membuat akun Supabase Auth; trigger database membuat profil berperan `karyawan` (peran tidak bisa dipilih pendaftar). Bila ada tepat satu akun atasan, pendaftar baru otomatis memakainya sebagai atasan. Opsional: isi env `SIGNUP_ALLOWED_DOMAINS` (misal `kantor.co.id`) untuk membatasi domain email. Bila konfirmasi email aktif di Supabase, atur **Site URL** di Authentication, URL Configuration ke alamat situs agar tautan konfirmasi benar.
