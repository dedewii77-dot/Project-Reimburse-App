import Link from "next/link";
import { Bell, ChevronDown, LogOut, User } from "lucide-react";
import { keluar } from "@/app/actions";
import type { Profil } from "@/lib/data/types";
import { PERAN_LABEL } from "@/lib/workflow";

function inisial(nama: string) {
  const p = nama.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export function Topbar({ user, perluTindakan }: { user: Profil; perluTindakan: number }) {
  const href = user.peran === "karyawan" ? "/pengajuan?status=perlu_perbaikan" : "/persetujuan";
  return (
    <div className="flex items-center justify-end gap-4">
      <Link
        href={href}
        className="relative rounded-full p-2 text-ink hover:bg-white"
        aria-label={perluTindakan > 0 ? `${perluTindakan} pemberitahuan` : "Tidak ada pemberitahuan baru"}
      >
        <Bell className="h-6 w-6" />
        {perluTindakan > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-canvas" />}
      </Link>
      <details className="group relative">
        <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-1 pr-2 hover:bg-white [&::-webkit-details-marker]:hidden">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
            {inisial(user.nama)}
          </span>
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
        </summary>
        <div className="card absolute right-0 z-20 mt-2 w-60 p-2 shadow-lg">
          <div className="border-b border-line px-3 pb-2 pt-1">
            <p className="text-sm font-bold">{user.nama}</p>
            <p className="text-xs text-muted">{PERAN_LABEL[user.peran]}</p>
          </div>
          <Link href="/profil" className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-brand-50">
            <User className="h-4 w-4" /> Profil
          </Link>
          <form action={keluar}>
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-brand-50">
              <LogOut className="h-4 w-4" /> Keluar
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
