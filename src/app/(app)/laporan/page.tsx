import { Ilustrasi } from "@/components/Ilustrasi";
import { KEBIJAKAN } from "@/lib/config";
import { wajibMasuk } from "@/lib/auth";
import { repo } from "@/lib/data";
import { STATUS_LABEL, rupiah } from "@/lib/workflow";
import type { StatusKlaim } from "@/lib/data/types";

export const metadata = { title: "Laporan" };

export default async function Laporan() {
  const user = await wajibMasuk(["atasan", "finance"]);
  const l = await repo.laporan(user);
  const kartu = [
    { label: "Median waktu pengajuan sampai dibayar", nilai: l.medianHariCair === null ? "-" : `${l.medianHariCair.toFixed(1).replace(".", ",")} hari`, ket: "Metrik utama PRD. Target sementara: turun 50% dari baseline." },
    { label: "Klaim pernah dikembalikan", nilai: l.persenDikembalikan === null ? "-" : `${l.persenDikembalikan}%`, ket: "Perlu perbaikan karena data atau bukti tidak lengkap." },
    { label: "Menunggu bayar", nilai: rupiah(l.nominalMenungguBayar), ket: "Sudah disetujui atasan, belum dibayar finance." },
    { label: `Menunggu atasan > ${KEBIJAKAN.slaPersetujuanHariKerja} hari kerja`, nilai: String(l.melewatiSla), ket: "Melewati SLA persetujuan (asumsi)." },
  ];
  const maks = Math.max(1, ...Object.values(l.perStatus));
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Laporan</h1>
        <p className="mt-1 text-muted">
          {user.peran === "finance" ? "Seluruh klaim." : "Klaim tim Anda."} Dihitung dari riwayat status ({l.jumlahKlaim} klaim).
        </p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Metrik">
        {kartu.map((k) => (
          <div key={k.label} className="card p-5">
            <p className="text-sm font-semibold text-muted">{k.label}</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">{k.nilai}</p>
            <p className="mt-2 text-xs text-muted">{k.ket}</p>
          </div>
        ))}
      </section>
      <section className="card p-6" aria-label="Klaim per status">
        <h2 className="mb-4 text-lg font-bold">Klaim per status</h2>
        {l.jumlahKlaim === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6">
            <Ilustrasi nama="kosong" lebar={150} />
            <p className="text-sm text-muted">Belum ada data.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {(Object.keys(STATUS_LABEL) as StatusKlaim[]).map((s) => (
              <li key={s} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm">
                <span className="font-semibold">{STATUS_LABEL[s]}</span>
                <span className="h-3 overflow-hidden rounded-full bg-brand-50">
                  <span className="block h-full rounded-full bg-brand-600" style={{ width: `${(l.perStatus[s] / maks) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">{l.perStatus[s]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
