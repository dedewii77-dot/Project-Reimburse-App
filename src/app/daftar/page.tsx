import Link from "next/link";
import { redirect } from "next/navigation";
import { Ilustrasi } from "@/components/Ilustrasi";
import { Logo } from "@/components/Logo";
import { ambilUser } from "@/lib/auth";
import { isDemo } from "@/lib/supabase/server";
import { DaftarForm } from "./DaftarForm";

export const metadata = { title: "Daftar" };

export default async function Daftar() {
  if (await ambilUser()) redirect("/beranda");
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-10 sm:px-14">
        <div className="mx-auto w-full max-w-md">
          <Logo ukuran={40} />
          <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Buat akun MyReimburse</h1>
          <p className="mt-2 text-muted">Daftar untuk mengajukan reimbursement. Peran atasan dan finance diatur oleh admin.</p>
          <div className="mt-8">
            {isDemo ? (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <strong>Mode demo.</strong> Pendaftaran aktif setelah database tersambung. Gunakan akun demo di halaman masuk.
              </p>
            ) : (
              <DaftarForm />
            )}
          </div>
          <p className="mt-6 text-sm text-muted">
            Sudah punya akun?{" "}
            <Link href="/masuk" className="font-semibold text-brand-700 hover:underline">
              Masuk
            </Link>
          </p>
        </div>
      </div>
      <div className="hidden items-center justify-center bg-brand-600 p-12 lg:flex">
        <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl">
          <Ilustrasi nama="berhasil" lebar={240} alt="" />
          <p className="mt-4 text-lg font-bold">Satu akun, semua pengajuan.</p>
          <p className="mt-1 text-sm text-muted">Lacak status dari diajukan sampai dibayar.</p>
        </div>
      </div>
    </div>
  );
}
