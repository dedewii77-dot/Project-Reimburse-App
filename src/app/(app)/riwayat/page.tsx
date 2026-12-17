import { DaftarPengajuan, type Params } from "@/components/DaftarPengajuan";
import { wajibMasuk } from "@/lib/auth";

export const metadata = { title: "Riwayat" };

export default async function Riwayat({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([wajibMasuk(), searchParams]);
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
