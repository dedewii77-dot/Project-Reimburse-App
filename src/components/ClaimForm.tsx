"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { buatKlaim, type StateAksi } from "@/app/actions";
import { KATEGORI, KEBIJAKAN } from "@/lib/config";
import { rupiah, ukuranFile } from "@/lib/workflow";

const AWAL: StateAksi = {};

export function ClaimForm({ hariIni }: { hariIni: string }) {
  const [state, aksi, pending] = useActionState(buatKlaim, AWAL);
  const [nominal, setNominal] = useState("");
  const [kategori, setKategori] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const batas = KATEGORI.find((k) => k.kode === kategori)?.batas;
  const angka = Number(nominal.replace(/\D/g, "")) || 0;
  const galat = state.galatField ?? {};

  function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const baru = Array.from(e.target.files ?? []);
    setFiles((lama) => [...lama, ...baru].slice(0, KEBIJAKAN.maksJumlahLampiran));
    e.target.value = "";
  }

  return (
    <form
      onSubmit={(e) => {
        // onSubmit (bukan action) agar isian tidak direset React saat ada galat validasi
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.delete("lampiran");
        files.forEach((f) => fd.append("lampiran", f));
        startTransition(() => aksi(fd));
      }}
      className="card space-y-5 p-6"
      noValidate
    >
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="tanggalPengeluaran" className="label">
            Tanggal pengeluaran
          </label>
          <input id="tanggalPengeluaran" name="tanggalPengeluaran" type="date" max={hariIni} required className="field" aria-invalid={!!galat.tanggalPengeluaran} />
          {galat.tanggalPengeluaran && <p className="mt-1 text-xs text-red-600">{galat.tanggalPengeluaran}</p>}
          <p className="mt-1 text-xs text-muted">Tenggat pengajuan: {KEBIJAKAN.tenggatPengajuanHari} hari sejak pengeluaran.</p>
        </div>
        <div>
          <label htmlFor="kategori" className="label">
            Kategori
          </label>
          <select id="kategori" name="kategori" required className="field" value={kategori} onChange={(e) => setKategori(e.target.value)} aria-invalid={!!galat.kategori}>
            <option value="" disabled>
              Pilih kategori
            </option>
            {KATEGORI.map((k) => (
              <option key={k.kode} value={k.kode}>
                {k.nama}
              </option>
            ))}
          </select>
          {galat.kategori && <p className="mt-1 text-xs text-red-600">{galat.kategori}</p>}
          {batas !== undefined && <p className="mt-1 text-xs text-muted">Batas kategori: {rupiah(batas)}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="nominal" className="label">
          Nominal (Rp)
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">Rp</span>
          <input
            id="nominal"
            name="nominal"
            inputMode="numeric"
            required
            placeholder="0"
            value={angka ? angka.toLocaleString("id-ID") : ""}
            onChange={(e) => setNominal(e.target.value)}
            className="field pl-10 tabular-nums"
            aria-invalid={!!galat.nominal}
          />
        </div>
        {galat.nominal && <p className="mt-1 text-xs text-red-600">{galat.nominal}</p>}
        {batas !== undefined && angka > batas && (
          <p className="mt-1 text-xs font-medium text-amber-700">Nominal melebihi batas kategori. Pengajuan tetap bisa dikirim, tetapi akan ditandai untuk diperiksa.</p>
        )}
      </div>

      <div>
        <label htmlFor="tujuan" className="label">
          Tujuan / keterangan
        </label>
        <textarea id="tujuan" name="tujuan" rows={3} maxLength={500} required className="field" placeholder="Contoh: Biaya perjalanan dinas ke Bandung" aria-invalid={!!galat.tujuan} />
        {galat.tujuan && <p className="mt-1 text-xs text-red-600">{galat.tujuan}</p>}
      </div>

      <div>
        <span className="label">Lampiran bukti (wajib)</span>
        <label
          htmlFor="lampiran"
          className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50/50 px-4 py-4 text-sm hover:bg-brand-50"
        >
          <Paperclip className="h-5 w-5 text-brand-600" aria-hidden />
          <span>
            <span className="font-semibold text-brand-700">Pilih berkas</span> atau foto struk
            <span className="block text-xs text-muted">
              JPG, PNG, atau PDF. Maksimal {KEBIJAKAN.maksUkuranLampiranMB} MB per berkas, {KEBIJAKAN.maksJumlahLampiran} berkas.
            </span>
          </span>
        </label>
        <input id="lampiran" type="file" accept="image/jpeg,image/png,application/pdf" multiple capture={undefined} onChange={pilih} className="sr-only" />
        {galat.lampiran && <p className="mt-1 text-xs text-red-600">{galat.lampiran}</p>}
        {files.length > 0 && (
          <ul className="mt-3 space-y-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span className="truncate">
                  {f.name} <span className="text-muted">({ukuranFile(f.size)})</span>
                </span>
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Hapus ${f.name}`} className="rounded p-1 hover:bg-red-50">
                  <X className="h-4 w-4 text-red-600" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
        <Link href="/pengajuan" className="btn-outline">
          Batal
        </Link>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Mengirim..." : "Kirim Pengajuan"}
        </button>
      </div>
    </form>
  );
}
