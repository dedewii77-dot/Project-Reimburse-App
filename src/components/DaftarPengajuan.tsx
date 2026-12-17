import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { ClaimsToolbar } from "./ClaimsToolbar";
import { Ilustrasi } from "./Ilustrasi";
import { Pagination } from "./Pagination";
import { StatusBadge } from "./StatusBadge";
import { KEBIJAKAN } from "@/lib/config";
import { repo } from "@/lib/data";
import type { FilterKlaim, Profil, StatusKlaim } from "@/lib/data/types";
import { STATUS_LABEL, rupiah, tanggalPendek } from "@/lib/workflow";

export type Params = Record<string, string | string[] | undefined>;
const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function DaftarPengajuan({
  user,
  basePath,
  params,
  judul = "Daftar Pengajuan",
  dasar,
  tampilPengaju = false,
  tanpaStatus = false,
  kosong = "Belum ada pengajuan.",
}: {
  user: Profil;
  basePath: string;
  params: Params;
  judul?: string;
  dasar: Pick<FilterKlaim, "cakupan" | "perluTindakan" | "selesai">;
  tampilPengaju?: boolean;
  tanpaStatus?: boolean;
  kosong?: string;
}) {
  const q = satu(params.q);
  const statusRaw = satu(params.status);
  const status = statusRaw && statusRaw in STATUS_LABEL ? (statusRaw as StatusKlaim) : undefined;
  const halaman = Math.max(1, parseInt(satu(params.halaman) ?? "1", 10) || 1);
  const hasil = await repo.daftarKlaim(user, { ...dasar, q, status, halaman });
  const adaFilter = Boolean(q || status);

  return (
    <section className="card overflow-hidden" aria-labelledby="judul-daftar">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
        <h2 id="judul-daftar" className="text-xl font-bold">
          {judul}
        </h2>
        <Suspense>
          <ClaimsToolbar tanpaStatus={tanpaStatus} />
        </Suspense>
      </div>

      {hasil.total === 0 ? (
        <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
          <Ilustrasi nama="kosong" lebar={170} />
          <p className="font-semibold">{adaFilter ? "Tidak ada pengajuan yang cocok." : kosong}</p>
          {adaFilter && <p className="text-sm text-muted">Coba ubah kata kunci atau filter status.</p>}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-canvas text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">No. Pengajuan</th>
                <th className="px-3 py-3 font-semibold">Tanggal Pengajuan</th>
                <th className="px-3 py-3 font-semibold">{tampilPengaju ? "Pengaju dan Keterangan" : "Keterangan"}</th>
                <th className="px-3 py-3 text-right font-semibold">Jumlah</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {hasil.baris.map((k) => (
                <tr key={k.id} className="hover:bg-brand-50/40">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium">{k.nomor}</td>
                  <td className="whitespace-nowrap px-3 py-3.5">{tanggalPendek(k.diajukanPada)}</td>
                  <td className="px-3 py-3.5">
                    {tampilPengaju && <span className="block text-xs font-semibold text-brand-700">{k.pengajuNama}</span>}
                    {k.tujuan}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums">{rupiah(k.nominal)}</td>
                  <td className="px-3 py-3.5">
                    <StatusBadge status={k.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <Link
                      href={`/pengajuan/${k.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                    >
                      Lihat Detail <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="border-t border-line">
        <Pagination
          basePath={basePath}
          params={{ q, status }}
          halaman={hasil.halaman}
          jumlahHalaman={hasil.jumlahHalaman}
          total={hasil.total}
          perHalaman={KEBIJAKAN.barisPerHalaman}
        />
      </div>
    </section>
  );
}
