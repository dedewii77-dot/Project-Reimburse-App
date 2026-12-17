import { KATEGORI } from "../config";
import { aksiTersedia, STATUS_BARU } from "../workflow";
import {
  adalahAtasanPengaju,
  daftarDariKlaim,
  dalamCakupan,
  dataInsightDari,
  laporanDari,
  ringkasanDari,
  type Konteks,
} from "./shared";
import { perluTindakanUser } from "../workflow";
import type {
  Aksi,
  FileUnggah,
  InputKlaim,
  Klaim,
  Profil,
  Repo,
  RiwayatStatus,
  StatusKlaim,
} from "./types";

/**
 * MODE DEMO: seluruh data di bawah FIKTIF. Disimpan di memori proses server dan hilang
 * saat server restart. Dipakai bila variabel Supabase belum diisi.
 */
export const PROFIL_DEMO: Profil[] = [
  { id: "u-dewi", nama: "Dewi Anggraini", email: "dewi@contoh.test", peran: "karyawan", atasanId: "u-budi" },
  { id: "u-andi", nama: "Andi Prakoso", email: "andi@contoh.test", peran: "karyawan", atasanId: "u-budi" },
  { id: "u-budi", nama: "Budi Santoso", email: "budi@contoh.test", peran: "atasan", atasanId: null },
  { id: "u-rina", nama: "Rina Kusuma", email: "rina@contoh.test", peran: "finance", atasanId: "u-budi" },
];

interface Store {
  klaim: Klaim[];
  riwayat: RiwayatStatus[];
  urut: number;
}

type Seed = [
  nomor: string,
  pengaju: string,
  tglKeluar: string,
  tglAjuan: string,
  kategori: string,
  nominal: number,
  tujuan: string,
  status: StatusKlaim,
  alasan?: string,
];

const SEED: Seed[] = [
  ["MRB-2026-1007", "u-dewi", "2026-11-07", "2026-11-10", "perjalanan_dinas", 3_500_000, "Biaya perjalanan dinas ke Bandung", "diajukan"],
  ["MRB-2026-1006", "u-dewi", "2026-10-26", "2026-10-28", "alat_tulis", 950_000, "Pembelian alat tulis kantor", "disetujui_atasan"],
  ["MRB-2026-1005", "u-dewi", "2026-10-18", "2026-10-20", "pelatihan", 2_750_000, "Biaya seminar ANRI", "dibayar"],
  ["MRB-2026-1004", "u-dewi", "2026-09-10", "2026-10-15", "transport", 650_000, "Transportasi rapat koordinasi", "ditolak", "Bukti tidak memuat tanggal dan melewati tenggat pengajuan."],
  ["MRB-2026-1003", "u-dewi", "2026-10-02", "2026-10-05", "akomodasi", 4_200_000, "Penginapan kegiatan workshop", "dibayar"],
  ["MRB-2026-1002", "u-dewi", "2026-09-22", "2026-09-24", "pelatihan", 3_100_000, "Pelatihan analisis data", "dibayar"],
  ["MRB-2026-1001", "u-dewi", "2026-09-12", "2026-09-14", "perjalanan_dinas", 2_200_000, "Perjalanan dinas ke Surabaya", "dibayar"],
  ["MRB-2026-1000", "u-dewi", "2026-09-03", "2026-09-04", "konsumsi", 780_000, "Konsumsi rapat bulanan", "disetujui_atasan"],
  ["MRB-2026-0999", "u-dewi", "2026-08-25", "2026-08-27", "akomodasi", 2_000_000, "Penginapan kunjungan lapangan", "dibayar"],
  ["MRB-2026-0998", "u-dewi", "2026-08-14", "2026-08-15", "transport", 420_000, "Taksi ke bandara", "disetujui_atasan"],
  ["MRB-2026-0997", "u-dewi", "2026-08-05", "2026-08-06", "konsumsi", 560_000, "Konsumsi tamu kantor", "perlu_perbaikan", "Struk tidak terbaca, mohon unggah ulang foto yang jelas."],
  ["MRB-2026-0996", "u-dewi", "2026-07-30", "2026-07-31", "alat_tulis", 340_000, "Pembelian map dan stabilo", "diajukan"],
  ["MRB-2026-1010", "u-andi", "2026-12-12", "2026-12-15", "transport", 275_000, "Transportasi kunjungan klien", "diajukan"],
  ["MRB-2026-1009", "u-andi", "2026-12-08", "2026-12-10", "perjalanan_dinas", 4_850_000, "Perjalanan dinas ke Medan", "disetujui_atasan"],
  ["MRB-2026-1008", "u-andi", "2026-11-20", "2026-11-22", "konsumsi", 640_000, "Konsumsi pelatihan internal", "dibayar"],
];

const NAMA = Object.fromEntries(PROFIL_DEMO.map((p) => [p.id, p.nama]));
const iso = (d: string, jam = 9) => `${d}T${String(jam).padStart(2, "0")}:00:00`;
const tambahHari = (d: string, n: number) => {
  const x = new Date(d + "T00:00:00");
  x.setDate(x.getDate() + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

function buatStore(): Store {
  const klaim: Klaim[] = [];
  const riwayat: RiwayatStatus[] = [];
  let r = 0;
  const catat = (k: Klaim, status: StatusKlaim, oleh: string, pada: string, alasan: string | null = null) =>
    riwayat.push({ id: `r${++r}`, klaimId: k.id, status, olehId: oleh, olehNama: NAMA[oleh], pada, alasan });

  SEED.forEach(([nomor, pengaju, tglKeluar, tglAjuan, kategori, nominal, tujuan, status, alasan], i) => {
    const k: Klaim = {
      id: `k${i + 1}`,
      nomor,
      pengajuId: pengaju,
      pengajuNama: NAMA[pengaju],
      tanggalPengeluaran: tglKeluar,
      kategori,
      nominal,
      tujuan,
      status,
      diajukanPada: iso(tglAjuan),
      dibayarPada: null,
      lampiran: [
        { id: `l${i}a`, nama: `struk-${nomor.slice(-4)}.jpg`, ukuran: 480_000 + i * 12_345, tipe: "image/jpeg" },
      ],
    };
    catat(k, "diajukan", pengaju, iso(tglAjuan));
    const atasan = "u-budi";
    if (status === "disetujui_atasan" || status === "dibayar") catat(k, "disetujui_atasan", atasan, iso(tambahHari(tglAjuan, 1), 14));
    if (status === "dibayar") {
      const tb = tambahHari(tglAjuan, 4);
      catat(k, "dibayar", "u-rina", iso(tb, 11), `Tanggal bayar ${tb}`);
      k.dibayarPada = iso(tb, 11);
    }
    if (status === "ditolak") catat(k, "ditolak", atasan, iso(tambahHari(tglAjuan, 1), 10), alasan ?? null);
    if (status === "perlu_perbaikan") catat(k, "perlu_perbaikan", atasan, iso(tambahHari(tglAjuan, 1), 10), alasan ?? null);
    klaim.push(k);
  });
  return { klaim, riwayat, urut: 1011 };
}

const g = globalThis as unknown as { __myreimburse_demo?: Store };
const store = () => (g.__myreimburse_demo ??= buatStore());

const ctx: Konteks = {
  atasanDari: (id) => PROFIL_DEMO.find((p) => p.id === id)?.atasanId ?? null,
};

const nowIso = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

/** Hari ini: waktu sekarang; hari lain: tengah hari. Tidak lebih awal dari saat diajukan. */
function waktuBayar(tanggal: string | undefined, diajukan: string) {
  const sekarang = nowIso();
  const w = !tanggal || tanggal === sekarang.slice(0, 10) ? sekarang : tanggal + "T12:00:00";
  return w < diajukan ? diajukan : w;
}

function lihat(user: Profil) {
  return store().klaim.filter(
    (k) => k.pengajuId === user.id || dalamCakupan(user, k, ctx, "tim"),
  );
}

export const demoRepo: Repo = {
  async profilById(id) {
    return PROFIL_DEMO.find((p) => p.id === id) ?? null;
  },
  async daftarProfilDemo() {
    return PROFIL_DEMO;
  },
  async daftarKlaim(user, f) {
    return daftarDariKlaim(lihat(user), user, f, ctx);
  },
  async ringkasan(user) {
    return ringkasanDari(lihat(user), user);
  },
  async jumlahPerluTindakan(user) {
    return lihat(user).filter((k) => perluTindakanUser(user, k, adalahAtasanPengaju(user, k, ctx))).length;
  },
  async ambilKlaim(user, id) {
    const k = lihat(user).find((x) => x.id === id);
    if (!k) return null;
    const riwayat = store()
      .riwayat.filter((r) => r.klaimId === id)
      .sort((a, b) => a.pada.localeCompare(b.pada));
    const atasanId = ctx.atasanDari(k.pengajuId);
    return { klaim: k, riwayat, atasanNama: atasanId ? NAMA[atasanId] : null, atasanId };
  },
  async buatKlaim(user, input: InputKlaim, files: FileUnggah[]) {
    if (!files.length) throw new Error("Lampiran bukti wajib diunggah.");
    const s = store();
    const id = `k${s.klaim.length + 1}-${Date.now()}`;
    const nomor = `MRB-${new Date().getFullYear()}-${s.urut++}`;
    const k: Klaim = {
      id,
      nomor,
      pengajuId: user.id,
      pengajuNama: user.nama,
      tanggalPengeluaran: input.tanggalPengeluaran,
      kategori: input.kategori,
      nominal: input.nominal,
      tujuan: input.tujuan,
      status: "diajukan",
      diajukanPada: nowIso(),
      dibayarPada: null,
      lampiran: files.map((f, i) => ({ id: `${id}-l${i}`, nama: f.nama, ukuran: f.ukuran, tipe: f.tipe })),
    };
    s.klaim.push(k);
    s.riwayat.push({ id: `r${s.riwayat.length + 1}-${Date.now()}`, klaimId: id, status: "diajukan", olehId: user.id, olehNama: user.nama, pada: k.diajukanPada, alasan: null });
    return { id };
  },
  async ubahStatus(user, id, aksi: Aksi, opsi) {
    const k = lihat(user).find((x) => x.id === id);
    if (!k) throw new Error("Klaim tidak ditemukan.");
    if (!aksiTersedia(user, k, adalahAtasanPengaju(user, k, ctx)).includes(aksi)) {
      throw new Error("Aksi ini tidak diizinkan untuk peran dan status saat ini.");
    }
    const s = store();
    k.status = STATUS_BARU[aksi];
    if (aksi === "ajukan_ulang") {
      k.diajukanPada = nowIso();
      (opsi.files ?? []).forEach((f, i) =>
        k.lampiran.push({ id: `${k.id}-n${Date.now()}${i}`, nama: f.nama, ukuran: f.ukuran, tipe: f.tipe }),
      );
    }
    if (aksi === "bayar") {
      k.dibayarPada = waktuBayar(opsi.tanggalBayar, k.diajukanPada);
    }
    s.riwayat.push({
      id: `r${s.riwayat.length + 1}-${Date.now()}`,
      klaimId: id,
      status: k.status,
      olehId: user.id,
      olehNama: user.nama,
      pada: aksi === "bayar" ? (k.dibayarPada as string) : nowIso(),
      alasan: opsi.alasan ?? (aksi === "bayar" ? `Tanggal bayar ${opsi.tanggalBayar}` : null),
    });
  },
  async laporan(user) {
    const rows = lihat(user);
    const ids = new Set(rows.map((r) => r.id));
    return laporanDari(rows, store().riwayat.filter((r) => ids.has(r.klaimId)));
  },
  async dataInsight(user) {
    return dataInsightDari(lihat(user), store().riwayat, user, ctx);
  },
};

export { KATEGORI };
