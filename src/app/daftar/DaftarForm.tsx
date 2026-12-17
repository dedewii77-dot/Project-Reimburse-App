"use client";

import { startTransition, useActionState } from "react";
import { daftar, type StateAksi } from "@/app/actions";

export function DaftarForm() {
  const [state, aksi, pending] = useActionState(daftar, {} as StateAksi);
  return (
    <form
      onSubmit={(e) => {
        // onSubmit (bukan action) agar isian tidak direset saat ada galat
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => aksi(fd));
      }}
      className="space-y-4"
    >
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}
      {state.pesan && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {state.pesan}
        </p>
      )}
      <div>
        <label htmlFor="nama" className="label">
          Nama lengkap
        </label>
        <input id="nama" name="nama" autoComplete="name" required minLength={2} maxLength={80} className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">
          Email kantor
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Kata sandi
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="field" />
        <p className="mt-1 text-xs text-muted">Minimal 8 karakter.</p>
      </div>
      <div>
        <label htmlFor="ulang" className="label">
          Ulangi kata sandi
        </label>
        <input id="ulang" name="ulang" type="password" autoComplete="new-password" required minLength={8} className="field" />
      </div>
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Mendaftarkan..." : "Daftar"}
      </button>
    </form>
  );
}
