import { ClaimForm } from "@/components/ClaimForm";
import { Ilustrasi } from "@/components/Ilustrasi";
import { wajibMasuk } from "@/lib/auth";
import { hariIniJakarta } from "@/lib/workflow";

export const metadata = { title: "Pengajuan Baru" };

export default async function PengajuanBaru() {
  await wajibMasuk();
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Pengajuan Baru</h1>
        <p className="mt-1 text-muted">Isi data pengeluaran dan unggah bukti. Atasan Anda akan langsung diberi tahu.</p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <ClaimForm hariIni={hariIniJakarta()} />
        <aside className="card hidden flex-col items-center gap-3 p-6 text-center lg:flex">
          <Ilustrasi nama="ajukan" lebar={230} alt="Memotret struk dengan ponsel" />
          <p className="font-bold">Foto struk yang jelas</p>
          <p className="text-sm text-muted">Pastikan tanggal, nama toko, dan total terbaca. Struk yang kabur sering dikembalikan.</p>
        </aside>
      </div>
    </>
  );
}
