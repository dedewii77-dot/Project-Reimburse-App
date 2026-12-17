# Deploy MyReimburse ke Vercel + domain Cloudflare

Aplikasi sudah siap di-deploy: `npm run build` lolos tanpa konfigurasi khusus, dan Vercel mengenali Next.js otomatis (tanpa `vercel.json`).

## 1. Hubungkan GitHub ke Vercel (sekali)
Vercel: Account Settings, Authentication, tambahkan **Login Connection GitHub**. Lalu pasang Vercel GitHub App pada repo `Project-Reimburse-App`.

## 2. Buat project
Import repo `dedewii77-dot/Project-Reimburse-App` (framework: Next.js, root: `/`). Production branch: `main`, jadi merge PR terlebih dahulu. Branch lain otomatis menjadi preview.

## 3. Environment variables (Production dan Preview)
| Nama | Nilai |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key project Supabase |

Keduanya memang publik (dipakai browser); keamanan data dijaga RLS. **Tanpa keduanya aplikasi jatuh ke mode demo**, jadi pastikan terisi di Production.

### Insight AI (Gemini, opsional)
Tambahkan `GEMINI_API_KEY` (Production dan Preview, tandai **Sensitive**). Jangan pakai awalan `NEXT_PUBLIC_`. Kunci hanya dibaca route `/api/insight` di server; tombol Insight AI di Beranda memanggilnya. Opsional `GEMINI_MODEL`. Setelah menambah variabel, redeploy agar terbaca.

## 4. Domain lewat Cloudflare DNS
Tambahkan domain di Vercel (Project, Settings, Domains), lalu di Cloudflare DNS:
- apex (`contoh.com`): record `A` ke `76.76.21.21`
- subdomain (`reimburse.contoh.com`): `CNAME` ke `cname.vercel-dns.com`
- awalnya set proxy ke **DNS only** (awan abu-abu) sampai sertifikat Vercel terbit.

## 5. Sebelum dipakai sungguhan
- Hapus atau ganti akun uji, dan buat akun pegawai asli di Supabase Auth.
- Konfirmasi angka kebijakan (`src/lib/config.ts`, tabel `kategori`).
- Tetapkan masa simpan bukti (PRD 5.6).
