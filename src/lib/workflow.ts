import { KATEGORI, KEBIJAKAN } from "./config";
import type { Aksi, Klaim, Peran, Profil, StatusKlaim } from "./data/types";

export const STATUS_LABEL: Record<StatusKlaim, string> = {
  diajukan: "Diajukan",
  disetujui_atasan: "Disetujui",
  dibayar: "Dibayar",
  perlu_perbaikan: "Perlu perbaikan",
  ditolak: "Ditolak",
};

export const PERAN_LABEL: Record<Peran, string> = {
  karyawan: "Karyawan",
  atasan: "Atasan penyetuju",
  finance: "Finance",
};

export const AKSI_LABEL: Record<Aksi, string> = {
  setujui: "Setujui",
  minta_perbaikan: "Minta perbaikan",
  tolak: "Tolak",
  bayar: "Tandai dibayar",
  ajukan_ulang: "Ajukan ulang",
};

/** Aksi yang memerlukan alasan tertulis (PRD 5.2: alasan wajib saat tolak / minta perbaikan) */
export const AKSI_BUTUH_ALASAN: Aksi[] = ["minta_perbaikan", "tolak", "ajukan_ulang"];

export const STATUS_BARU: Record<Aksi, StatusKlaim> = {
  setujui: "disetujui_atasan",
  minta_perbaikan: "perlu_perbaikan",
  tolak: "ditolak",
  bayar: "dibayar",
  ajukan_ulang: "diajukan",
};

/**
 * Siapa boleh melakukan apa. `adalahAtasanPengaju` = user adalah atasan langsung pengaju.
 * Cermin dari fungsi SQL `ubah_status_klaim` (supabase/migrations).
 */
export function aksiTersedia(user: Profil, klaim: Klaim, adalahAtasanPengaju: boolean): Aksi[] {
  const milikSendiri = klaim.pengajuId === user.id;
  switch (klaim.status) {
    case "diajukan":
      if (!milikSendiri && adalahAtasanPengaju) return ["setujui", "minta_perbaikan", "tolak"];
      return [];
    case "disetujui_atasan":
      if (user.peran === "finance" && !milikSendiri) return ["bayar", "minta_perbaikan", "tolak"];
      return [];
    case "perlu_perbaikan":
      return milikSendiri ? ["ajukan_ulang"] : [];
    default:
      return [];
  }
}

export function perluTindakanUser(user: Profil, klaim: Klaim, adalahAtasanPengaju: boolean) {
  const a = aksiTersedia(user, klaim, adalahAtasanPengaju);
  // Untuk karyawan, "ajukan ulang" bukan antrian persetujuan
  return a.some((x) => x !== "ajukan_ulang");
}

export function namaKategori(kode: string) {
  return KATEGORI.find((k) => k.kode === kode)?.nama ?? kode;
}

export interface Peringatan {
  tingkat: "info" | "peringatan";
  teks: string;
}

/** Pemeriksaan kebijakan (PRD 5.3) untuk membantu atasan dan finance. */
export function periksaKebijakan(k: Klaim): Peringatan[] {
  const out: Peringatan[] = [];
  const kat = KATEGORI.find((x) => x.kode === k.kategori);
  if (kat && k.nominal > kat.batas) {
    out.push({
      tingkat: "peringatan",
      teks: `Nominal melebihi batas kategori ${kat.nama} (${rupiah(kat.batas)}).`,
    });
  }
  const selisih =
    (new Date(k.diajukanPada.slice(0, 10)).getTime() - new Date(k.tanggalPengeluaran).getTime()) / 86_400_000;
  if (selisih > KEBIJAKAN.tenggatPengajuanHari) {
    out.push({
      tingkat: "peringatan",
      teks: `Diajukan ${Math.round(selisih)} hari setelah pengeluaran, melewati tenggat ${KEBIJAKAN.tenggatPengajuanHari} hari.`,
    });
  }
  if (k.nominal > KEBIJAKAN.batasPersetujuanKedua) {
    out.push({
      tingkat: "info",
      teks: `Di atas ${rupiah(KEBIJAKAN.batasPersetujuanKedua)}: kebijakan meminta persetujuan tingkat kedua (belum diwajibkan sistem pada MVP ini).`,
    });
  }
  if (k.lampiran.length === 0) {
    out.push({ tingkat: "peringatan", teks: "Tidak ada lampiran bukti." });
  }
  return out;
}

export function rupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function tanggalPendek(iso: string) {
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  return `${String(d.getDate()).padStart(2, "0")} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function tanggalWaktu(iso: string) {
  const d = new Date(iso);
  return `${tanggalPendek(iso)}, ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
}

export function ukuranFile(b: number) {
  return b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
}

/** Hari kerja (Sen-Jum) antara dua waktu, tanpa kalender libur. */
export function hariKerjaAntara(dari: Date, sampai: Date) {
  let n = 0;
  const d = new Date(dari);
  d.setHours(0, 0, 0, 0);
  const end = new Date(sampai);
  end.setHours(0, 0, 0, 0);
  while (d < end) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w !== 0 && w !== 6) n++;
  }
  return n;
}

/** Tanggal hari ini (YYYY-MM-DD) di zona waktu Jakarta. */
export function hariIniJakarta() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}
