import Link from "next/link";
import { Plus } from "lucide-react";
import { DaftarPengajuan, type Params } from "@/components/DaftarPengajuan";
import { wajibMasuk } from "@/lib/auth";

export const metadata = { title: "Pengajuan" };

export default async function Pengajuan({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([wajibMasuk(), searchParams]);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Pengajuan</h1>
          <p className="mt-1 text-muted">Semua pengajuan reimbursement yang Anda buat.</p>
        </div>
        <Link href="/pengajuan/baru" className="btn-primary">
          <Plus className="h-5 w-5" aria-hidden /> Pengajuan Baru
        </Link>
      </header>
      <DaftarPengajuan user={user} basePath="/pengajuan" params={params} dasar={{ cakupan: "saya" }} judul="Pengajuan Saya" />
    </>
  );
}
