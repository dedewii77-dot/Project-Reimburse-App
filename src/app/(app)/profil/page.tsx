import { wajibMasuk } from "@/lib/auth";
import { repo } from "@/lib/data";
import { PERAN_LABEL } from "@/lib/workflow";

export const metadata = { title: "Profil" };

export default async function Profil() {
  const user = await wajibMasuk();
  const atasan = user.atasanId ? await repo.profilById(user.atasanId) : null;
  const baris = [
    ["Nama", user.nama],
    ["Email", user.email],
    ["Peran", PERAN_LABEL[user.peran]],
    ["Atasan penyetuju", atasan?.nama ?? "Belum ditetapkan"],
  ];
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Profil</h1>
        <p className="mt-1 text-muted">Data akun Anda.</p>
      </header>
      <section className="card max-w-2xl p-6">
        <dl className="divide-y divide-line">
          {baris.map(([a, b]) => (
            <div key={a} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
              <dt className="text-sm text-muted">{a}</dt>
              <dd className="font-semibold">{b}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">Peran dan atasan diatur oleh admin. Hubungi finance bila ada yang keliru.</p>
      </section>
    </>
  );
}
