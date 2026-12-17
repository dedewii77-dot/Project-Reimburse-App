"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { STATUS_LABEL } from "@/lib/workflow";

export function ClaimsToolbar({ tanpaStatus = false }: { tanpaStatus?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [, mulai] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function ubah(kunci: string, nilai: string) {
    const p = new URLSearchParams(sp.toString());
    if (nilai) p.set(kunci, nilai);
    else p.delete(kunci);
    p.delete("halaman");
    mulai(() => router.replace(`${path}?${p.toString()}`, { scroll: false }));
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="relative min-w-60 flex-1 sm:flex-none">
        <span className="sr-only">Cari pengajuan</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={q}
          placeholder="Cari berdasarkan nomor, keterangan..."
          className="field rounded-full pl-10 sm:w-80"
          onChange={(e) => {
            setQ(e.target.value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => ubah("q", e.target.value.trim()), 350);
          }}
        />
      </label>
      {!tanpaStatus && (
        <label>
          <span className="sr-only">Filter status</span>
          <select
            className="field w-auto rounded-full pr-8 font-semibold"
            value={sp.get("status") ?? ""}
            onChange={(e) => ubah("status", e.target.value)}
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
