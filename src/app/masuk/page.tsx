import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { masukDemo } from "@/app/actions";
import { Ilustrasi } from "@/components/Ilustrasi";
import { Logo } from "@/components/Logo";
import { ambilUser } from "@/lib/auth";
import { repo } from "@/lib/data";
import { isDemo } from "@/lib/supabase/server";
import { PERAN_LABEL } from "@/lib/workflow";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Masuk" };

export default async function Masuk() {
  if (await ambilUser()) redirect("/beranda");
  const demo = isDemo ? await repo.daftarProfilDemo?.() : null;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-10 sm:px-14">
        <div className="mx-auto w-full max-w-md">
          <Logo ukuran={40} />
          <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Masuk ke MyReimburse</h1>
          <p className="mt-2 text-muted">Pantau dan kelola pengajuan reimbursement Anda.</p>

          <div className="mt-8">
            {demo ? (
              <section aria-label="Akun demo" className="space-y-3">
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <strong>Mode demo.</strong> Database belum disambungkan. Semua data fiktif dan hilang saat server dimulai ulang. Pilih peran untuk mencoba:
                </p>
                {demo.map((p) => (
                  <form key={p.id} action={masukDemo}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left transition hover:border-brand-400 hover:bg-brand-50">
                      <span>
                        <span className="block font-bold">{p.nama}</span>
                        <span className="text-sm text-muted">{PERAN_LABEL[p.peran]}</span>
                      </span>
                      <LogIn className="h-5 w-5 text-brand-600" aria-hidden />
                    </button>
                  </form>
                ))}
              </section>
            ) : (
              <LoginForm />
            )}
          </div>
          {!demo && (
            <p className="mt-6 text-sm text-muted">
              Belum punya akun?{" "}
              <Link href="/daftar" className="font-semibold text-brand-700 hover:underline">
                Daftar
              </Link>
            </p>
          )}
        </div>
      </div>
      <div className="relative hidden items-center justify-center overflow-hidden bg-brand-600 p-12 lg:flex">
        <div aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/50" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-700/50" />
        <div className="relative max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl">
          <Ilustrasi nama="ajukan" lebar={260} alt="Mengunggah foto struk" />
          <p className="mt-4 text-lg font-bold">Foto struk, kirim, selesai.</p>
          <p className="mt-1 text-sm text-muted">Status pengajuan selalu terlihat dari diajukan sampai dibayar.</p>
        </div>
        <Image src="/assets/brand/logo-mark-white.png" alt="" width={120} height={114} className="absolute bottom-8 right-8 opacity-20" />
      </div>
    </div>
  );
}
