import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  basePath,
  params,
  halaman,
  jumlahHalaman,
  total,
  perHalaman,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  halaman: number;
  jumlahHalaman: number;
  total: number;
  perHalaman: number;
}) {
  const href = (h: number) => {
    const p = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && p.set(k, v));
    if (h > 1) p.set("halaman", String(h));
    const s = p.toString();
    return s ? `${basePath}${basePath.includes("?") ? "&" : "?"}${s}` : basePath;
  };
  const dari = total === 0 ? 0 : (halaman - 1) * perHalaman + 1;
  const sampai = Math.min(total, halaman * perHalaman);
  const kotak = "flex h-9 min-w-9 items-center justify-center rounded-lg border border-line px-2 text-sm font-semibold";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm text-muted">
      <p>
        Menampilkan {dari}–{sampai} dari {total} pengajuan
      </p>
      {jumlahHalaman > 1 && (
        <nav aria-label="Halaman" className="flex items-center gap-1.5">
          {halaman > 1 ? (
            <Link href={href(halaman - 1)} className={`${kotak} text-ink hover:bg-brand-50`} aria-label="Halaman sebelumnya">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          ) : (
            <span className={`${kotak} text-slate-300`} aria-hidden>
              <ChevronLeft className="h-4 w-4" />
            </span>
          )}
          {Array.from({ length: jumlahHalaman }, (_, i) => i + 1).map((h) => (
            <Link
              key={h}
              href={href(h)}
              aria-current={h === halaman ? "page" : undefined}
              className={`${kotak} ${h === halaman ? "border-brand-600 bg-brand-600 text-white" : "text-ink hover:bg-brand-50"}`}
            >
              {h}
            </Link>
          ))}
          {halaman < jumlahHalaman ? (
            <Link href={href(halaman + 1)} className={`${kotak} text-ink hover:bg-brand-50`} aria-label="Halaman berikutnya">
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className={`${kotak} text-slate-300`} aria-hidden>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
