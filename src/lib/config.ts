/**
 * Konfigurasi kebijakan. SEMUA angka di sini berlabel ASUMSI (lihat PRD bagian 5.3 dan 7):
 * pemilik kebijakan perlu mengonfirmasi sebelum dipakai sungguhan.
 */
export const KEBIJAKAN = {
  /** SLA persetujuan atasan, hari kerja (PRD 5.2, Asumsi) */
  slaPersetujuanHariKerja: 2,
  /** Tenggat pengajuan sejak tanggal pengeluaran, hari (PRD 5.3, "misalnya 30 hari") */
  tenggatPengajuanHari: 30,
  /** Nominal di atas ini butuh persetujuan tingkat kedua (PRD 5.3). Baru ditandai, belum diwajibkan. */
  batasPersetujuanKedua: 5_000_000,
  /** Ukuran lampiran */
  maksUkuranLampiranMB: 5,
  maksJumlahLampiran: 5,
  tipeLampiran: ["image/jpeg", "image/png", "application/pdf"],
  /** Baris per halaman di tabel */
  barisPerHalaman: 5,
} as const;

export const KATEGORI = [
  { kode: "transport", nama: "Transportasi", batas: 1_500_000 },
  { kode: "perjalanan_dinas", nama: "Perjalanan dinas", batas: 6_000_000 },
  { kode: "akomodasi", nama: "Akomodasi", batas: 5_000_000 },
  { kode: "konsumsi", nama: "Konsumsi dan rapat", batas: 1_000_000 },
  { kode: "alat_tulis", nama: "Alat tulis dan perlengkapan", batas: 1_000_000 },
  { kode: "pelatihan", nama: "Pelatihan dan seminar", batas: 5_000_000 },
  { kode: "lainnya", nama: "Lainnya", batas: 1_000_000 },
] as const;

export const APP_NAME = "MyReimburse";
