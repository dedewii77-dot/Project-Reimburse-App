import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, FileCheck2, Lock, Timer } from "lucide-react";
import { Ilustrasi, type NamaIlustrasi } from "@/components/Ilustrasi";
import { Logo } from "@/components/Logo";
import { KEBIJAKAN } from "@/lib/config";

const LANGKAH: { n: NamaIlustrasi; judul: string; teks: string }[] = [
  { n: "ajukan", judul: "Ajukan dengan bukti", teks: "Isi satu formulir, foto struk dari ponsel. Pengajuan tanpa lampiran tidak bisa terkirim, jadi tidak ada klaim yang tertunda karena bukti hilang." },
  { n: "setujui", judul: "Atasan memutuskan", teks: `Atasan menyetujui atau mengembalikan dengan alasan, dengan target ${KEBIJAKAN.slaPersetujuanHariKerja} hari kerja. Semua konteks ada di satu halaman.` },
  { n: "bayar", judul: "Finance membayar", teks: "Data sudah rapi dan siap bayar. Finance memeriksa batas kebijakan lalu mencatat tanggal bayar. Tanpa ketik ulang." },
];

const MANFAAT = [
  { ikon: Eye, judul: "Status selalu terlihat", teks: "Diajukan, disetujui, dibayar, atau perlu perbaikan: pengaju tahu posisinya tanpa bertanya lewat chat." },
  { ikon: FileCheck2, judul: "Cek kebijakan otomatis", teks: "Batas per kategori dan tenggat pengajuan ditandai sejak awal agar klaim lebih jarang dikembalikan." },
  { ikon: Timer, judul: "Waktu cair terukur", teks: "Riwayat status mencatat tiap langkah, sehingga median waktu cair dan klaim tertahan bisa dilaporkan." },
  { ikon: Lock, judul: "Bukti tersimpan aman", teks: "Struk adalah data pribadi. Akses dibatasi per peran: pengaju hanya melihat klaimnya, finance melihat semua." },
];

export default function Landing() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Logo ukuran={34} />
          <nav className="flex items-center gap-2 sm:gap-6" aria-label="Utama">
            <a href="#cara-kerja" className="hidden text-sm font-semibold text-ink hover:text-brand-700 sm:inline">
              Cara kerja
            </a>
            <a href="#manfaat" className="hidden text-sm font-semibold text-ink hover:text-brand-700 sm:inline">
              Manfaat
            </a>
            <Link href="/daftar" className="hidden text-sm font-semibold text-ink hover:text-brand-700 sm:inline">
              Daftar
            </Link>
            <Link href="/masuk" className="btn-primary">
              Masuk
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50 to-white">
          <div aria-hidden className="absolute -right-32 -top-32 -z-10 h-[32rem] w-[32rem] rounded-full bg-brand-100/70 blur-3xl" />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-14 lg:grid-cols-[1fr_1.15fr] lg:pb-24 lg:pt-20">
            <div>
              <p className="mb-4 inline-block rounded-full bg-brand-100 px-3.5 py-1 text-sm font-semibold text-brand-800">Reimbursement kantor</p>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
                Ajukan, setujui, dan bayar reimbursement <span className="text-brand-600">tanpa tanya sana-sini</span>.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                MyReimburse menyatukan pengajuan, bukti, persetujuan atasan, dan pembayaran finance dalam satu alur. Setiap klaim punya nomor dan status yang bisa dilacak.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/masuk" className="btn-primary px-6 py-3 text-base">
                  Mulai Ajukan <ArrowRight className="h-5 w-5" aria-hidden />
                </Link>
                <a href="#cara-kerja" className="btn-outline px-6 py-3 text-base">
                  Lihat cara kerja
                </a>
              </div>
            </div>
            <div className="relative">
              <Image
                src="/assets/hero/dashboard-laptop.webp"
                alt="Tampilan dashboard MyReimburse di laptop: ringkasan pengajuan dan daftar pengajuan"
                width={1672}
                height={941}
                priority
                sizes="(min-width: 1024px) 640px, 100vw"
                className="h-auto w-full rounded-3xl shadow-2xl shadow-brand-900/15"
              />
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 lg:py-24">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">Tiga langkah, satu alur</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted">Dari struk di tangan sampai dana cair, tiap langkah punya pemilik yang jelas.</p>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {LANGKAH.map((l, i) => (
              <li key={l.n} className="card flex flex-col items-center p-7 text-center">
                <Ilustrasi nama={l.n} lebar={220} alt="" />
                <span className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{l.judul}</h3>
                <p className="mt-2 text-sm text-muted">{l.teks}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="manfaat" className="scroll-mt-20 bg-canvas py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-center text-3xl font-extrabold tracking-tight">Dibuat untuk yang mengajukan, menyetujui, dan membayar</h2>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MANFAAT.map((m) => (
                <div key={m.judul} className="card p-6">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                    <m.ikon className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-bold">{m.judul}</h3>
                  <p className="mt-1.5 text-sm text-muted">{m.teks}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
          <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-brand-600 p-8 text-white sm:p-12 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Siap mengajukan reimbursement pertama Anda?</h2>
              <p className="mt-3 max-w-lg text-white/85">Masuk, tekan Pengajuan Baru, dan lampirkan bukti. Sisanya diikuti lewat status.</p>
              <Link href="/masuk" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-brand-700 hover:bg-brand-50">
                Masuk ke MyReimburse <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <div className="hidden rounded-2xl bg-white p-4 md:block">
              <Ilustrasi nama="berhasil" lebar={200} alt="" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted">
          <Logo ukuran={26} />
          <p>Versi pratinjau. Data yang tampil di mode demo adalah fiktif.</p>
        </div>
      </footer>
    </div>
  );
}
