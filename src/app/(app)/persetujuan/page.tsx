import Link from "next/link";
import { DaftarPengajuan, type Params } from "@/components/DaftarPengajuan";
import { wajibMasuk } from "@/lib/auth";

export const metadata = { title: "Persetujuan" };

export default async function Persetujuan({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([wajibMasuk(["atasan", "finance"]), searchParams]);
  const semua = params.tampil === "semua";
  const tab = (aktif: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold ${aktif ? "bg-brand-600 text-white" : "bg-white text-ink hover:bg-brand-50 border border-line"}`;
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Persetujuan</h1>
        <p className="mt-1 text-muted">
          {user.peran === "atasan"
            ? "Pengajuan dari tim Anda. Target keputusan 2 hari kerja."
            : "Pengajuan yang sudah disetujui atasan dan siap diperiksa serta dibayar."}
        </p>
      </header>
      <div className="flex gap-2">
        <Link href="/persetujuan" className={tab(!semua)}>
          Perlu tindakan
        </Link>
        <Link href="/persetujuan?tampil=semua" className={tab(semua)}>
          {user.peran === "atasan" ? "Semua dari tim" : "Semua pengajuan"}
        </Link>
      </div>
      <DaftarPengajuan
        key={semua ? "semua" : "perlu"}
        user={user}
        basePath={semua ? "/persetujuan?tampil=semua" : "/persetujuan"}
        params={params}
        judul={semua ? "Semua Pengajuan" : "Menunggu Tindakan Anda"}
        dasar={{ cakupan: "tim", perluTindakan: !semua }}
        tampilPengaju
        tanpaStatus={!semua}
        kosong="Tidak ada pengajuan yang menunggu tindakan Anda."
      />
    </>
  );
}
