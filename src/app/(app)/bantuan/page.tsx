import { Ilustrasi, type NamaIlustrasi } from "@/components/Ilustrasi";
import { KATEGORI, KEBIJAKAN } from "@/lib/config";
import { rupiah } from "@/lib/workflow";

export const metadata = { title: "Bantuan" };

const LANGKAH: { n: NamaIlustrasi; judul: string; teks: string }[] = [
  { n: "ajukan", judul: "1. Ajukan", teks: "Isi tanggal, kategori, nominal, dan tujuan. Lampirkan foto atau PDF bukti. Tanpa lampiran, pengajuan tidak bisa dikirim." },
  { n: "setujui", judul: "2. Atasan memutuskan", teks: `Atasan menyetujui, meminta perbaikan, atau menolak dengan alasan, target ${KEBIJAKAN.slaPersetujuanHariKerja} hari kerja.` },
  { n: "bayar", judul: "3. Finance membayar", teks: "Finance memeriksa bukti dan batas kebijakan, lalu menandai dibayar beserta tanggal bayar." },
];

const FAQ = [
  ["Apa arti tiap status?", "Diajukan: menunggu atasan. Disetujui: lolos atasan, menunggu finance. Dibayar: selesai. Perlu perbaikan: dikembalikan, bisa diajukan ulang. Ditolak: tidak dibayar, bisa dibuat pengajuan baru."],
  ["Berapa lama batas mengajukan?", `${KEBIJAKAN.tenggatPengajuanHari} hari sejak tanggal pengeluaran.`],
  ["Bukti apa yang diterima?", `JPG, PNG, atau PDF, maksimal ${KEBIJAKAN.maksUkuranLampiranMB} MB per berkas.`],
  ["Pengajuan saya dikembalikan, apa yang harus dilakukan?", "Buka detail pengajuan, baca alasannya, perbaiki atau tambah lampiran, lalu pilih Ajukan ulang."],
];

export default function Bantuan() {
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Bantuan</h1>
        <p className="mt-1 text-muted">Cara kerja pengajuan reimbursement.</p>
      </header>
      <section className="grid gap-4 md:grid-cols-3" aria-label="Alur">
        {LANGKAH.map((l) => (
          <div key={l.n} className="card flex flex-col items-center p-5 text-center">
            <Ilustrasi nama={l.n} lebar={190} alt="" />
            <h2 className="mt-3 font-bold">{l.judul}</h2>
            <p className="mt-1 text-sm text-muted">{l.teks}</p>
          </div>
        ))}
      </section>
      <section className="card divide-y divide-line" aria-label="Pertanyaan umum">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group px-6 py-4">
            <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">{q}</summary>
            <p className="mt-2 text-sm text-muted">{a}</p>
          </details>
        ))}
      </section>
      <section className="card p-6" aria-label="Batas kategori">
        <h2 className="mb-1 text-lg font-bold">Batas per kategori</h2>
        <p className="mb-4 text-xs text-muted">Angka sementara (asumsi) sampai dikonfirmasi pemilik kebijakan.</p>
        <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {KATEGORI.map((k) => (
            <li key={k.kode} className="flex justify-between border-b border-line py-2">
              <span>{k.nama}</span>
              <span className="font-semibold tabular-nums">{rupiah(k.batas)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
