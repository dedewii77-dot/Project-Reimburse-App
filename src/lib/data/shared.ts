import { KATEGORI, KEBIJAKAN } from "../config";
import { hariKerjaAntara, perluTindakanUser } from "../workflow";
import type {
  DataInsight,
  FilterKlaim,
  HasilDaftar,
  Klaim,
  LaporanData,
  Profil,
  Ringkasan,
  RiwayatStatus,
  StatusKlaim,
} from "./types";

/** Fungsi murni untuk daftar, ringkasan, dan laporan. Dipakai oleh mode demo dan mode Supabase. */
export interface Konteks {
  /** id atasan langsung dari pengaju */
  atasanDari(pengajuId: string): string | null;
}

export function dalamCakupan(user: Profil, k: Klaim, ctx: Konteks, cakupan: "saya" | "tim") {
  if (cakupan === "saya") return k.pengajuId === user.id;
  if (user.peran === "finance") return true;
  if (user.peran === "atasan") return k.pengajuId !== user.id && ctx.atasanDari(k.pengajuId) === user.id;
  return false;
}

export function adalahAtasanPengaju(user: Profil, k: Klaim, ctx: Konteks) {
  return ctx.atasanDari(k.pengajuId) === user.id;
}

export function daftarDariKlaim(semua: Klaim[], user: Profil, f: FilterKlaim, ctx: Konteks): HasilDaftar {
  const q = f.q?.trim().toLowerCase();
  let rows = semua.filter((k) => dalamCakupan(user, k, ctx, f.cakupan));
  if (f.status) rows = rows.filter((k) => k.status === f.status);
  if (f.perluTindakan) rows = rows.filter((k) => perluTindakanUser(user, k, adalahAtasanPengaju(user, k, ctx)));
  if (f.selesai) rows = rows.filter((k) => k.status === "dibayar" || k.status === "ditolak");
  if (q) {
    rows = rows.filter(
      (k) =>
        k.nomor.toLowerCase().includes(q) ||
        k.tujuan.toLowerCase().includes(q) ||
        k.pengajuNama.toLowerCase().includes(q),
    );
  }
  rows.sort((a, b) => b.nomor.localeCompare(a.nomor));
  const per = KEBIJAKAN.barisPerHalaman;
  const jumlahHalaman = Math.max(1, Math.ceil(rows.length / per));
  const halaman = Math.min(Math.max(1, f.halaman), jumlahHalaman);
  return { baris: rows.slice((halaman - 1) * per, halaman * per), total: rows.length, halaman, jumlahHalaman };
}

export function ringkasanDari(semua: Klaim[], user: Profil): Ringkasan {
  const saya = semua.filter((k) => k.pengajuId === user.id);
  return {
    total: saya.length,
    disetujui: saya.filter((k) => k.status === "disetujui_atasan" || k.status === "dibayar").length,
    nominalDibayar: saya.filter((k) => k.status === "dibayar").reduce((s, k) => s + k.nominal, 0),
    ditolak: saya.filter((k) => k.status === "ditolak").length,
  };
}

export function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Metrik utama PRD: median(tanggal cair − tanggal diajukan), dihitung dari riwayat status. */
export function laporanDari(semua: Klaim[], riwayat: RiwayatStatus[]): LaporanData {
  const perStatus: Record<StatusKlaim, number> = {
    diajukan: 0,
    disetujui_atasan: 0,
    dibayar: 0,
    perlu_perbaikan: 0,
    ditolak: 0,
  };
  semua.forEach((k) => perStatus[k.status]++);

  const byKlaim = new Map<string, RiwayatStatus[]>();
  riwayat.forEach((r) => byKlaim.set(r.klaimId, [...(byKlaim.get(r.klaimId) ?? []), r]));

  const durasi: number[] = [];
  let dikembalikan = 0;
  let melewatiSla = 0;
  for (const k of semua) {
    const h = (byKlaim.get(k.id) ?? []).sort((a, b) => a.pada.localeCompare(b.pada));
    const awal = h.find((x) => x.status === "diajukan");
    const bayar = h.find((x) => x.status === "dibayar");
    if (awal && bayar) {
      durasi.push((new Date(bayar.pada).getTime() - new Date(awal.pada).getTime()) / 86_400_000);
    }
    if (h.some((x) => x.status === "perlu_perbaikan")) dikembalikan++;
    if (k.status === "diajukan") {
      const mulai = new Date((h.filter((x) => x.status === "diajukan").pop() ?? awal)?.pada ?? k.diajukanPada);
      if (hariKerjaAntara(mulai, new Date()) > KEBIJAKAN.slaPersetujuanHariKerja) melewatiSla++;
    }
  }
  return {
    jumlahKlaim: semua.length,
    medianHariCair: median(durasi),
    persenDikembalikan: semua.length ? Math.round((dikembalikan / semua.length) * 100) : null,
    perStatus,
    nominalMenungguBayar: semua.filter((k) => k.status === "disetujui_atasan").reduce((s, k) => s + k.nominal, 0),
    melewatiSla,
  };
}

/**
 * Agregat untuk insight AI. Sengaja TIDAK memuat nama orang, nomor klaim, tujuan, atau
 * teks bebas lain: hanya angka dan kode kategori, supaya data pribadi tidak keluar ke penyedia AI.
 */
export function dataInsightDari(semua: Klaim[], riwayat: RiwayatStatus[], user: Profil, ctx: Konteks): DataInsight {
  const rows = semua.filter((k) => k.pengajuId === user.id || dalamCakupan(user, k, ctx, "tim"));
  const lap = laporanDari(rows, riwayat.filter((r) => rows.some((k) => k.id === r.klaimId)));
  const statuses = Object.keys(lap.perStatus) as StatusKlaim[];
  const perStatus = Object.fromEntries(
    statuses.map((s) => {
      const x = rows.filter((k) => k.status === s);
      return [s, { jumlah: x.length, nominal: x.reduce((t, k) => t + k.nominal, 0) }];
    }),
  ) as DataInsight["perStatus"];
  const perKategori = KATEGORI.map((c) => {
    const x = rows.filter((k) => k.kategori === c.kode);
    return {
      kategori: c.nama,
      jumlah: x.length,
      nominal: x.reduce((t, k) => t + k.nominal, 0),
      batasPerKlaim: c.batas,
      melebihiBatas: x.filter((k) => k.nominal > c.batas).length,
    };
  }).filter((c) => c.jumlah > 0);
  const bulan = new Map<string, { jumlah: number; nominal: number }>();
  rows.forEach((k) => {
    const b = k.tanggalPengeluaran.slice(0, 7);
    const v = bulan.get(b) ?? { jumlah: 0, nominal: 0 };
    bulan.set(b, { jumlah: v.jumlah + 1, nominal: v.nominal + k.nominal });
  });
  const total = rows.reduce((t, k) => t + k.nominal, 0);
  return {
    cakupan: user.peran === "finance" ? "seluruh_perusahaan" : user.peran === "atasan" ? "tim" : "diri_sendiri",
    jumlahKlaim: rows.length,
    totalNominal: total,
    rataRataNominal: rows.length ? Math.round(total / rows.length) : 0,
    perStatus,
    perKategori,
    perBulan: [...bulan.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([b, v]) => ({ bulan: b, ...v })),
    medianHariCair: lap.medianHariCair === null ? null : Math.round(lap.medianHariCair * 10) / 10,
    persenDikembalikan: lap.persenDikembalikan,
    menungguAtasan: lap.perStatus.diajukan,
    melewatiSla: lap.melewatiSla,
    menungguBayarNominal: lap.nominalMenungguBayar,
  };
}
