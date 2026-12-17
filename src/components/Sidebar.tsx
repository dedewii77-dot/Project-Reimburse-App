"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, CircleHelp, ClipboardCheck, FileText, History, Home, LogOut, Menu, User, X } from "lucide-react";
import { Logo } from "./Logo";
import type { Peran } from "@/lib/data/types";
import { keluar } from "@/app/actions";

interface Item {
  href: string;
  label: string;
  ikon: typeof Home;
  peran?: Peran[];
}

const MENU: Item[] = [
  { href: "/beranda", label: "Beranda", ikon: Home },
  { href: "/pengajuan", label: "Pengajuan", ikon: FileText },
  { href: "/persetujuan", label: "Persetujuan", ikon: ClipboardCheck, peran: ["atasan", "finance"] },
  { href: "/riwayat", label: "Riwayat", ikon: History },
  { href: "/laporan", label: "Laporan", ikon: BarChart3, peran: ["atasan", "finance"] },
  { href: "/profil", label: "Profil", ikon: User },
  { href: "/bantuan", label: "Bantuan", ikon: CircleHelp },
];

export function Sidebar({ peran, perluTindakan }: { peran: Peran; perluTindakan: number }) {
  const path = usePathname();
  const [buka, setBuka] = useState(false);
  const aktif = (href: string) => path === href || (href !== "/beranda" && path.startsWith(href + "/"));

  const nav = (
    <nav className="flex flex-1 flex-col" aria-label="Menu utama">
      <ul className="space-y-1.5">
        {MENU.filter((m) => !m.peran || m.peran.includes(peran)).map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              onClick={() => setBuka(false)}
              aria-current={aktif(m.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition ${
                aktif(m.href) ? "bg-white/20 text-white ring-1 ring-white/25" : "text-white/85 hover:bg-white/10"
              }`}
            >
              <m.ikon className="h-5 w-5" aria-hidden />
              <span className="flex-1">{m.label}</span>
              {m.href === "/persetujuan" && perluTindakan > 0 && (
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-brand-700">{perluTindakan}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <form action={keluar} className="mt-auto border-t border-white/20 pt-4">
        <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/85 hover:bg-white/10">
          <LogOut className="h-5 w-5" aria-hidden />
          Keluar
        </button>
      </form>
    </nav>
  );

  return (
    <>
      {/* desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-brand-600 px-4 py-7 text-white lg:flex">
        <div className="mb-10 flex justify-center">
          <Logo varian="putih" tumpuk ukuran={56} href="/beranda" />
        </div>
        {nav}
      </aside>
      {/* mobile */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-brand-600 px-4 py-3 lg:hidden">
        <Logo varian="putih" ukuran={30} href="/beranda" />
        <button onClick={() => setBuka(true)} aria-label="Buka menu" className="rounded-lg p-2 text-white hover:bg-white/10">
          <Menu className="h-6 w-6" />
        </button>
      </div>
      {buka && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setBuka(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-brand-600 px-4 py-6 text-white shadow-xl">
            <button onClick={() => setBuka(false)} aria-label="Tutup menu" className="mb-4 self-end rounded-lg p-2 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
            {nav}
          </div>
        </div>
      )}
    </>
  );
}
