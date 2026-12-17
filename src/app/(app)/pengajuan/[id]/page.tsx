import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, TriangleAlert, Info } from "lucide-react";
import { AksiPanel } from "@/components/AksiPanel";
import { Ilustrasi } from "@/components/Ilustrasi";
import { StatusBadge } from "@/components/StatusBadge";
import { wajibMasuk } from "@/lib/auth";
import { repo } from "@/lib/data";
import {
  AKSI_LABEL,
  STATUS_LABEL,
  aksiTersedia,
  hariIniJakarta,
  namaKategori,
  periksaKebijakan,
  rupiah,
  tanggalPendek,
  tanggalWaktu,
  ukuranFile,
} from "@/lib/workflow";
import type { Aksi } from "@/lib/data/types";

export const metadata = { title: "Detail Pengajuan" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const PESAN_OK: Record<string, string> = {
  setujui: "Pengajuan disetujui dan diteruskan ke finance.",
  minta_perbaikan: "Permintaan perbaikan dikirim ke pengaju.",
  tolak: "Pengajuan ditolak.",
  bayar: "Pengajuan ditandai dibayar.",
  ajukan_ulang: "Pengajuan diajukan ulang dan menunggu atasan.",
};

export default async function Detail({ params, searchParams }: Props) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, wajibMasuk()]);
  const data = await repo.ambilKlaim(user, id);
  if (!data) notFound();
  const { klaim: k, riwayat, atasanNama } = data;

  const adalahAtasan = data.atasanId === user.id;
  const aksi = aksiTersedia(user, k, adalahAtasan);
  const peringatan = user.id === k.pengajuId && k.status !== "diajukan" ? [] : periksaKebijakan(k);
  const ok = typeof sp.ok === "string" ? PESAN_OK[sp.ok] : null;
  const baru = sp.baru === "1";
  const urls = repo.urlLampiran ? await Promise.all(k.lampiran.map((l) => repo.urlLampiran!(user, l))) : k.lampiran.map(() => null);

  const alasanTerakhir = [...riwayat].reverse().find((r) => r.alasan && (r.status === "ditolak" || r.status === "perlu_perbaikan"));

  return (
    <>
      <Link href="/pengajuan" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke daftar
      </Link>

      {(baru || ok) && (
        <div className="card flex flex-wrap items-center gap-5 border-emerald-200 bg-emerald-50 p-5" role="status">
          <Ilustrasi nama="berhasil" lebar={110} />
          <div>
            <p className="font-bold text-emerald-900">{baru ? "Pengajuan terkirim" : "Berhasil"}</p>
            <p className="text-sm text-emerald-900/80">
              {baru ? `Nomor ${k.nomor}. Atasan Anda diberi tahu, target keputusan dalam 2 hari kerja.` : ok}
            </p>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">No. Pengajuan</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{k.nomor}</h1>
        </div>
        <StatusBadge status={k.status} />
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card p-6" aria-label="Rincian">
            <p className="text-2xl font-extrabold tabular-nums">{rupiah(k.nominal)}</p>
            <p className="mt-1 text-lg">{k.tujuan}</p>
            <dl className="mt-5 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              {[
                ["Pengaju", k.pengajuNama],
                ["Atasan penyetuju", atasanNama ?? "-"],
                ["Kategori", namaKategori(k.kategori)],
                ["Tanggal pengeluaran", tanggalPendek(k.tanggalPengeluaran)],
                ["Tanggal pengajuan", tanggalPendek(k.diajukanPada)],
                ["Tanggal bayar", k.dibayarPada ? tanggalPendek(k.dibayarPada) : "-"],
              ].map(([a, b]) => (
                <div key={a}>
                  <dt className="text-muted">{a}</dt>
                  <dd className="font-semibold">{b}</dd>
                </div>
              ))}
            </dl>
          </section>

          {alasanTerakhir && (k.status === "ditolak" || k.status === "perlu_perbaikan") && (
            <section className={`card flex gap-4 p-5 ${k.status === "ditolak" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
              <Ilustrasi nama="galat" lebar={90} className="hidden sm:block" />
              <div>
                <p className="font-bold">{k.status === "ditolak" ? "Alasan penolakan" : "Perlu perbaikan"}</p>
                <p className="mt-1 text-sm">{alasanTerakhir.alasan}</p>
                <p className="mt-1 text-xs text-muted">oleh {alasanTerakhir.olehNama}</p>
                {k.status === "ditolak" && k.pengajuId === user.id && (
                  <Link href="/pengajuan/baru" className="btn-outline mt-3">
                    Buat pengajuan baru
                  </Link>
                )}
              </div>
            </section>
          )}

          {peringatan.length > 0 && (
            <section className="card space-y-2 p-5" aria-label="Pemeriksaan kebijakan">
              <h2 className="font-bold">Pemeriksaan kebijakan</h2>
              {peringatan.map((p) => (
                <p key={p.teks} className={`flex gap-2 text-sm ${p.tingkat === "peringatan" ? "text-amber-800" : "text-sky-800"}`}>
                  {p.tingkat === "peringatan" ? <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
                  {p.teks}
                </p>
              ))}
              <p className="text-xs text-muted">Batas dan tenggat adalah asumsi sampai dikonfirmasi pemilik kebijakan.</p>
            </section>
          )}

          <section className="card p-6" aria-label="Lampiran">
            <h2 className="mb-3 text-lg font-bold">Lampiran bukti</h2>
            <ul className="divide-y divide-line">
              {k.lampiran.map((l, i) => (
                <li key={l.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <FileText className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{l.nama}</span>
                  <span className="text-muted">{ukuranFile(l.ukuran)}</span>
                  {urls[i] ? (
                    <a href={urls[i]!} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 hover:underline">
                      Buka
                    </a>
                  ) : (
                    <span className="text-xs text-muted">pratinjau demo</span>
                  )}
                </li>
              ))}
              {k.lampiran.length === 0 && <li className="py-2 text-sm text-muted">Tidak ada lampiran.</li>}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {aksi.length > 0 && <AksiPanel id={k.id} aksi={aksi as Aksi[]} hariIni={hariIniJakarta()} />}
          <section className="card p-5" aria-label="Riwayat status">
            <h2 className="mb-4 text-lg font-bold">Riwayat status</h2>
            <ol className="relative space-y-5 border-l-2 border-brand-100 pl-5">
              {riwayat.map((r) => (
                <li key={r.id} className="relative">
                  <span className="absolute -left-[1.72rem] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" />
                  <p className="text-sm font-bold">{STATUS_LABEL[r.status]}</p>
                  <p className="text-xs text-muted">
                    {r.olehNama} · {tanggalWaktu(r.pada)}
                  </p>
                  {r.alasan && <p className="mt-1 rounded-lg bg-canvas px-3 py-2 text-sm">{r.alasan}</p>}
                </li>
              ))}
            </ol>
            {aksi.length === 0 && <p className="mt-4 text-xs text-muted">Tidak ada tindakan yang perlu Anda lakukan{k.pengajuId !== user.id ? " pada pengajuan ini" : ""}.</p>}
            <p className="sr-only">{AKSI_LABEL.setujui}</p>
          </section>
        </div>
      </div>
    </>
  );
}
