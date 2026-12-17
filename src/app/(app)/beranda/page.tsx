import Link from "next/link";
import { ChevronRight, CircleCheck, CircleX, FileText, Plus, Wallet } from "lucide-react";
import { InsightAI } from "@/components/InsightAI";
import { DaftarPengajuan, type Params } from "@/components/DaftarPengajuan";
import { wajibMasuk } from "@/lib/auth";
import { repo } from "@/lib/data";
import { rupiah } from "@/lib/workflow";

export const metadata = { title: "Beranda" };

export default async function Beranda({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await wajibMasuk();
  const [params, r, perlu] = await Promise.all([searchParams, repo.ringkasan(user), repo.jumlahPerluTindakan(user)]);

  const kartu = [
    { href: "/pengajuan", nilai: String(r.total), label: "Pengajuan", ikon: FileText, warna: "bg-sky-50 border-sky-100", chip: "bg-sky-100 text-sky-600" },
    { href: "/pengajuan?status=disetujui_atasan", nilai: String(r.disetujui), label: "Disetujui", ikon: CircleCheck, warna: "bg-emerald-50 border-emerald-100", chip: "bg-emerald-100 text-emerald-600" },
    { href: "/pengajuan?status=dibayar", nilai: rupiah(r.nominalDibayar), label: "Dibayar", ikon: Wallet, warna: "bg-blue-50 border-blue-100", chip: "bg-blue-100 text-blue-600" },
    { href: "/pengajuan?status=ditolak", nilai: String(r.ditolak), label: "Ditolak", ikon: CircleX, warna: "bg-rose-50 border-rose-100", chip: "bg-rose-100 text-rose-600" },
  ];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Halo, {user.nama.split(" ")[0]}!</h1>
          <p className="mt-1 text-muted">Kelola pengajuan reimbursement Anda dengan mudah.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <InsightAI />
          <Link href="/pengajuan/baru" className="btn-primary px-5 py-3 text-base">
            <Plus className="h-5 w-5" aria-hidden /> Pengajuan Baru
          </Link>
        </div>
      </header>

      {user.peran !== "karyawan" && perlu > 0 && (
        <Link
          href="/persetujuan"
          className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          <span>{perlu} pengajuan menunggu tindakan Anda.</span>
          <span className="flex items-center gap-1">
            Buka antrian <ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        </Link>
      )}

      <section aria-label="Ringkasan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kartu.map((k) => (
          <Link key={k.label} href={k.href} className={`flex items-center gap-4 rounded-2xl border p-4 transition hover:shadow-md ${k.warna}`}>
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${k.chip}`}>
              <k.ikon className="h-7 w-7" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block whitespace-nowrap text-xl font-extrabold leading-tight tabular-nums xl:text-[1.35rem]">{k.nilai}</span>
              <span className="text-sm text-muted">{k.label}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
          </Link>
        ))}
      </section>

      <DaftarPengajuan user={user} basePath="/beranda" params={params} dasar={{ cakupan: "saya" }} kosong="Belum ada pengajuan. Mulai dengan menekan Pengajuan Baru." />
    </>
  );
}
