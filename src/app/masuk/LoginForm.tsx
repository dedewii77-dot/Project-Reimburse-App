"use client";

import { useActionState } from "react";
import { masuk, type StateAksi } from "@/app/actions";

export function LoginForm() {
  const [state, aksi, pending] = useActionState(masuk, {} as StateAksi);
  return (
    <form action={aksi} className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}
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
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        {pending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
