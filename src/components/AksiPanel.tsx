"use client";

import { startTransition, useActionState, useState } from "react";
import { ubahStatus, type StateAksi } from "@/app/actions";
import type { Aksi } from "@/lib/data/types";
import { AKSI_BUTUH_ALASAN, AKSI_LABEL } from "@/lib/workflow";

const AWAL: StateAksi = {};
const GAYA: Record<Aksi, string> = {
  setujui: "btn-primary",
  bayar: "btn-primary",
  ajukan_ulang: "btn-primary",
  minta_perbaikan: "btn-outline",
  tolak: "btn-danger",
};

export function AksiPanel({ id, aksi: daftar, hariIni }: { id: string; aksi: Aksi[]; hariIni: string }) {
  const [state, kirim, pending] = useActionState(ubahStatus, AWAL);
  const [pilih, setPilih] = useState<Aksi | null>(daftar.length === 1 ? daftar[0] : null);
  const butuhAlasan = pilih ? AKSI_BUTUH_ALASAN.includes(pilih) : false;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => kirim(fd));
      }}
      className="card space-y-4 p-5"
    >
      <h2 className="text-lg font-bold">Tindakan</h2>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="aksi" value={pilih ?? ""} />
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {daftar.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setPilih(a)}
            aria-pressed={pilih === a}
            className={`${pilih === a ? GAYA[a] : "btn-outline"} ${pilih === a ? "" : ""}`}
          >
            {AKSI_LABEL[a]}
          </button>
        ))}
      </div>

      {pilih === "bayar" && (
        <div>
          <label htmlFor="tanggalBayar" className="label">
            Tanggal bayar
          </label>
          <input id="tanggalBayar" name="tanggalBayar" type="date" max={hariIni} defaultValue={hariIni} required className="field" />
          <p className="mt-1 text-xs text-muted">Pastikan bukti dan batas kebijakan sudah diperiksa.</p>
        </div>
      )}
      {butuhAlasan && (
        <div>
          <label htmlFor="alasan" className="label">
            {pilih === "ajukan_ulang" ? "Catatan perbaikan" : "Alasan (wajib)"}
          </label>
          <textarea id="alasan" name="alasan" rows={3} required minLength={3} className="field" placeholder={pilih === "ajukan_ulang" ? "Jelaskan apa yang sudah diperbaiki" : "Jelaskan alasannya kepada pengaju"} />
        </div>
      )}
      {pilih === "ajukan_ulang" && (
        <div>
          <label htmlFor="lampiran" className="label">
            Tambah lampiran (opsional)
          </label>
          <input id="lampiran" name="lampiran" type="file" multiple accept="image/jpeg,image/png,application/pdf" className="field text-sm" />
        </div>
      )}

      {pilih && (
        <button type="submit" disabled={pending} className={GAYA[pilih]}>
          {pending ? "Memproses..." : `Konfirmasi: ${AKSI_LABEL[pilih]}`}
        </button>
      )}
    </form>
  );
}
