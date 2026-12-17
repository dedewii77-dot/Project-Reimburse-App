import Link from "next/link";
import { DaftarPengajuan, type Params } from "@/components/DaftarPengajuan";
import { wajibMasuk } from "@/lib/auth";

export const metadata = { title: "Riwayat" };

export default async function Riwayat({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([wajibMasuk(), searchParams]);

  if (user.peran === "karyawan") {
    return (
      <>
        <header>
          <h1 className="text-3xl font-extrabold tracking-tight">Riwayat</h1>
          <p className="mt-1 text-muted">Pengajuan Anda yang sudah selesai: dibayar atau ditolak.</p>
        </header>
        <DaftarPengajuan user={user} basePath="/riwayat" params={params} judul="Pengajuan Selesai" dasar={{ cakupan: "saya", selesai: true }} kosong="Belum ada pengajuan yang selesai." />
      </>
    );
  }

  // Atasan dan finance: riwayat tim/semua pengajuan, semua status (disetujui, dibayar, ditolak, dst.),
  // plus tab untuk pengajuan milik sendiri.
  const saya = params.tampil === "saya";
  const tab = (aktif: boolean) =>
    `rounded-full px-4 py-2 text-sm font-semibold ${aktif ? "bg-brand-600 text-white" : "bg-white text-ink hover:bg-brand-50 border border-line"}`;
  const label = user.peran === "atasan" ? "Pengajuan tim" : "Semua pengajuan";
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Riwayat</h1>
        <p className="mt-1 text-muted">
          {saya
            ? "Pengajuan Anda sendiri yang sudah selesai: dibayar atau ditolak."
            : user.peran === "atasan"
              ? "Seluruh pengajuan dari tim Anda, untuk semua status termasuk yang disetujui, dibayar, dan ditolak."
              : "Seluruh pengajuan perusahaan, untuk semua status termasuk yang disetujui, dibayar, dan ditolak."}
        </p>
      </header>
      <div className="flex gap-2">
        <Link href="/riwayat" className={tab(!saya)}>
          {label}
        </Link>
        <Link href="/riwayat?tampil=saya" className={tab(saya)}>
          Pengajuan saya
        </Link>
      </div>
      {saya ? (
        <DaftarPengajuan key="saya" user={user} basePath="/riwayat?tampil=saya" params={params} judul="Pengajuan Saya yang Selesai" dasar={{ cakupan: "saya", selesai: true }} kosong="Belum ada pengajuan Anda yang selesai." />
      ) : (
        <DaftarPengajuan key="tim" user={user} basePath="/riwayat" params={params} judul={label} dasar={{ cakupan: "tim" }} tampilPengaju kosong="Belum ada pengajuan." />
      )}
    </>
  );
}
