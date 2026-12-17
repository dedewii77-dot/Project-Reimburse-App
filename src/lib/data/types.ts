export type Peran = "karyawan" | "atasan" | "finance";

export type StatusKlaim =
  | "diajukan"
  | "disetujui_atasan"
  | "dibayar"
  | "perlu_perbaikan"
  | "ditolak";

export type Aksi = "setujui" | "minta_perbaikan" | "tolak" | "bayar" | "ajukan_ulang";

export interface Profil {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
  atasanId: string | null;
}

export interface Lampiran {
  id: string;
  nama: string;
  ukuran: number;
  tipe: string;
  /** path di storage (mode Supabase) */
  path?: string;
}

export interface Klaim {
  id: string;
  nomor: string;
  pengajuId: string;
  pengajuNama: string;
  tanggalPengeluaran: string; // YYYY-MM-DD
  kategori: string; // kode
  nominal: number;
  tujuan: string;
  status: StatusKlaim;
  diajukanPada: string; // ISO
  dibayarPada: string | null; // ISO / YYYY-MM-DD
  lampiran: Lampiran[];
}

export interface RiwayatStatus {
  id: string;
  klaimId: string;
  status: StatusKlaim;
  olehId: string;
  olehNama: string;
  pada: string; // ISO
  alasan: string | null;
}

export interface FilterKlaim {
  q?: string;
  status?: StatusKlaim;
  /** "saya" = klaim yang diajukan user, "tim" = klaim bawahan (atasan) atau semua (finance) */
  cakupan: "saya" | "tim";
  /** hanya yang menunggu tindakan user */
  perluTindakan?: boolean;
  /** hanya klaim selesai (dibayar/ditolak) */
  selesai?: boolean;
  halaman: number;
}

export interface HasilDaftar {
  baris: Klaim[];
  total: number;
  halaman: number;
  jumlahHalaman: number;
}

export interface Ringkasan {
  total: number;
  disetujui: number;
  nominalDibayar: number;
  ditolak: number;
}

export interface LaporanData {
  jumlahKlaim: number;
  medianHariCair: number | null;
  persenDikembalikan: number | null;
  perStatus: Record<StatusKlaim, number>;
  nominalMenungguBayar: number;
  melewatiSla: number;
}

export interface InputKlaim {
  tanggalPengeluaran: string;
  kategori: string;
  nominal: number;
  tujuan: string;
}

export interface FileUnggah {
  nama: string;
  tipe: string;
  ukuran: number;
  data: ArrayBuffer;
}

export interface Repo {
  profilById(id: string): Promise<Profil | null>;
  daftarProfilDemo?(): Promise<Profil[]>;
  daftarKlaim(user: Profil, f: FilterKlaim): Promise<HasilDaftar>;
  ringkasan(user: Profil): Promise<Ringkasan>;
  jumlahPerluTindakan(user: Profil): Promise<number>;
  ambilKlaim(user: Profil, id: string): Promise<{ klaim: Klaim; riwayat: RiwayatStatus[]; atasanNama: string | null; atasanId: string | null } | null>;
  buatKlaim(user: Profil, input: InputKlaim, files: FileUnggah[]): Promise<{ id: string }>;
  ubahStatus(
    user: Profil,
    id: string,
    aksi: Aksi,
    opsi: { alasan?: string; tanggalBayar?: string; files?: FileUnggah[] },
  ): Promise<void>;
  laporan(user: Profil): Promise<LaporanData>;
  /** Ringkasan agregat (tanpa nama/teks bebas) untuk insight AI, hanya dari klaim yang boleh dilihat user. */
  dataInsight(user: Profil): Promise<DataInsight>;
  urlLampiran?(user: Profil, lampiran: Lampiran): Promise<string | null>;
}

export interface DataInsight {
  cakupan: "diri_sendiri" | "tim" | "seluruh_perusahaan";
  jumlahKlaim: number;
  totalNominal: number;
  rataRataNominal: number;
  perStatus: Record<StatusKlaim, { jumlah: number; nominal: number }>;
  perKategori: { kategori: string; jumlah: number; nominal: number; batasPerKlaim: number; melebihiBatas: number }[];
  perBulan: { bulan: string; jumlah: number; nominal: number }[];
  medianHariCair: number | null;
  persenDikembalikan: number | null;
  menungguAtasan: number;
  melewatiSla: number;
  menungguBayarNominal: number;
}
