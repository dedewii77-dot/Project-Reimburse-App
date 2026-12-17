"use client";

import { useRef, useState } from "react";
import { Lightbulb, Loader2, Sparkles, X } from "lucide-react";

interface Hasil {
  ringkasan: string;
  temuan: string[];
  saran: string[];
}

export function InsightAI() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);

  async function minta() {
    dlg.current?.showModal();
    setMemuat(true);
    setGalat(null);
    setHasil(null);
    try {
      const res = await fetch("/api/insight", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setGalat(j.error ?? "Gagal memuat insight.");
      else setHasil(j.hasil);
    } catch {
      setGalat("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <>
      <button type="button" onClick={minta} className="btn-outline px-5 py-3 text-base">
        <Sparkles className="h-5 w-5 text-brand-600" aria-hidden /> Insight AI
      </button>
      <dialog
        ref={dlg}
        aria-labelledby="insight-judul"
        onClick={(e) => e.target === dlg.current && dlg.current?.close()}
        className="m-auto w-[min(92vw,40rem)] rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="insight-judul" className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="h-5 w-5 text-brand-600" aria-hidden /> Insight reimbursement
          </h2>
          <button type="button" onClick={() => dlg.current?.close()} aria-label="Tutup" className="rounded-full p-1.5 hover:bg-brand-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5" aria-live="polite">
          {memuat && (
            <p className="flex items-center gap-2 text-muted">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Menganalisis data pengajuan...
            </p>
          )}
          {galat && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p>{galat}</p>
              <button type="button" onClick={minta} className="btn-outline mt-3 px-4 py-2 text-sm">
                Coba lagi
              </button>
            </div>
          )}
          {hasil && (
            <>
              <p className="text-base font-semibold leading-relaxed">{hasil.ringkasan}</p>
              {hasil.temuan.length > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">Temuan</h3>
                  <ul className="list-disc space-y-1.5 pl-5">
                    {hasil.temuan.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              )}
              {hasil.saran.length > 0 && (
                <section className="rounded-xl bg-brand-50 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-brand-700">
                    <Lightbulb className="h-4 w-4" aria-hidden /> Saran
                  </h3>
                  <ul className="list-disc space-y-1.5 pl-5">
                    {hasil.saran.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
        <p className="border-t border-line px-6 py-3 text-xs text-muted">
          Dibuat oleh AI (Gemini) dari angka ringkas pengajuan yang boleh Anda lihat. Nama, tujuan, dan lampiran tidak dikirim. Periksa kembali sebelum dipakai mengambil keputusan.
        </p>
      </dialog>
    </>
  );
}
