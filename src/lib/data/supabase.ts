import { randomUUID } from "node:crypto";
import { adalahAtasanPengaju, dataInsightDari, daftarDariKlaim, laporanDari, ringkasanDari, type Konteks } from "./shared";
import { perluTindakanUser } from "../workflow";
import { supabaseServer } from "../supabase/server";
import type {
  Aksi,
  FileUnggah,
  InputKlaim,
  Klaim,
  Lampiran,
  Profil,
  Repo,
  RiwayatStatus,
  StatusKlaim,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Db = Awaited<ReturnType<typeof supabaseServer>>;

const KLAIM_SELECT =
  "id, nomor, pengaju_id, tanggal_pengeluaran, kategori_kode, nominal, tujuan, status, diajukan_pada, dibayar_pada, pengaju:profil!klaim_pengaju_id_fkey(nama), lampiran(id, path, nama_berkas, tipe, ukuran)";

function petaKlaim(r: any): Klaim {
  return {
    id: r.id,
    nomor: r.nomor,
    pengajuId: r.pengaju_id,
    pengajuNama: r.pengaju?.nama ?? "-",
    tanggalPengeluaran: r.tanggal_pengeluaran,
    kategori: r.kategori_kode,
    nominal: Number(r.nominal),
    tujuan: r.tujuan,
    status: r.status as StatusKlaim,
    diajukanPada: r.diajukan_pada,
    dibayarPada: r.dibayar_pada,
    lampiran: (r.lampiran ?? []).map(
      (l: any): Lampiran => ({ id: l.id, nama: l.nama_berkas, tipe: l.tipe, ukuran: Number(l.ukuran), path: l.path }),
    ),
  };
}

function petaProfil(r: any): Profil {
  return { id: r.id, nama: r.nama, email: r.email, peran: r.peran, atasanId: r.atasan_id };
}

async function muat(db: Db) {
  const [k, p] = await Promise.all([
    db.from("klaim").select(KLAIM_SELECT).order("nomor", { ascending: false }),
    db.from("profil").select("id, atasan_id"),
  ]);
  if (k.error) throw new Error(k.error.message);
  if (p.error) throw new Error(p.error.message);
  const atasan = new Map<string, string | null>((p.data ?? []).map((x: any) => [x.id, x.atasan_id]));
  const ctx: Konteks = { atasanDari: (id) => atasan.get(id) ?? null };
  return { klaim: (k.data ?? []).map(petaKlaim), ctx };
}

async function unggah(db: Db, userId: string, klaimId: string, files: FileUnggah[]) {
  const hasil: { path: string; nama: string; tipe: string; ukuran: number }[] = [];
  try {
    for (const f of files) {
      const aman = f.nama.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80);
      const path = `${userId}/${klaimId}/${randomUUID()}-${aman}`;
      const { error } = await db.storage.from("lampiran").upload(path, f.data, { contentType: f.tipe });
      if (error) throw new Error(`Gagal mengunggah ${f.nama}: ${error.message}`);
      hasil.push({ path, nama: f.nama, tipe: f.tipe, ukuran: f.ukuran });
    }
  } catch (e) {
    if (hasil.length) await db.storage.from("lampiran").remove(hasil.map((h) => h.path));
    throw e;
  }
  return hasil;
}

export const supabaseRepo: Repo = {
  async profilById(id) {
    const db = await supabaseServer();
    const { data } = await db.from("profil").select("*").eq("id", id).maybeSingle();
    return data ? petaProfil(data) : null;
  },
  async daftarKlaim(user, f) {
    const { klaim, ctx } = await muat(await supabaseServer());
    return daftarDariKlaim(klaim, user, f, ctx);
  },
  async ringkasan(user) {
    const { klaim } = await muat(await supabaseServer());
    return ringkasanDari(klaim, user);
  },
  async jumlahPerluTindakan(user) {
    const { klaim, ctx } = await muat(await supabaseServer());
    return klaim.filter((k) => perluTindakanUser(user, k, adalahAtasanPengaju(user, k, ctx))).length;
  },
  async ambilKlaim(user, id) {
    const db = await supabaseServer();
    const [k, r] = await Promise.all([
      db.from("klaim").select(KLAIM_SELECT).eq("id", id).maybeSingle(),
      db.from("riwayat_status").select("id, klaim_id, status, oleh_id, oleh_nama, pada, alasan").eq("klaim_id", id).order("pada"),
    ]);
    if (!k.data) return null;
    const klaim = petaKlaim(k.data);
    const { data: pengaju } = await db.from("profil").select("atasan_id").eq("id", klaim.pengajuId).maybeSingle();
    let atasanNama: string | null = null;
    if (pengaju?.atasan_id) {
      const { data: a } = await db.from("profil").select("nama").eq("id", pengaju.atasan_id).maybeSingle();
      atasanNama = a?.nama ?? null;
    }
    const riwayat: RiwayatStatus[] = (r.data ?? []).map((x: any) => ({
      id: x.id,
      klaimId: x.klaim_id,
      status: x.status,
      olehId: x.oleh_id,
      olehNama: x.oleh_nama,
      pada: x.pada,
      alasan: x.alasan,
    }));
    void user;
    return { klaim, riwayat, atasanNama, atasanId: pengaju?.atasan_id ?? null };
  },
  async buatKlaim(user, input: InputKlaim, files) {
    if (!files.length) throw new Error("Lampiran bukti wajib diunggah.");
    const db = await supabaseServer();
    const id = randomUUID();
    const lampiran = await unggah(db, user.id, id, files);
    const { error } = await db.rpc("buat_klaim", {
      p_id: id,
      p_tanggal: input.tanggalPengeluaran,
      p_kategori: input.kategori,
      p_nominal: input.nominal,
      p_tujuan: input.tujuan,
      p_lampiran: lampiran,
    });
    if (error) {
      await db.storage.from("lampiran").remove(lampiran.map((l) => l.path));
      throw new Error(error.message);
    }
    return { id };
  },
  async ubahStatus(user, id, aksi: Aksi, opsi) {
    const db = await supabaseServer();
    const lampiran = opsi.files?.length ? await unggah(db, user.id, id, opsi.files) : null;
    const { error } = await db.rpc("ubah_status_klaim", {
      p_klaim: id,
      p_aksi: aksi,
      p_alasan: opsi.alasan ?? null,
      p_tanggal_bayar: opsi.tanggalBayar ?? null,
      p_lampiran: lampiran,
    });
    if (error) {
      if (lampiran) await db.storage.from("lampiran").remove(lampiran.map((l) => l.path));
      throw new Error(error.message);
    }
  },
  async laporan() {
    const db = await supabaseServer();
    const { klaim } = await muat(db);
    const { data } = await db
      .from("riwayat_status")
      .select("id, klaim_id, status, oleh_id, oleh_nama, pada, alasan");
    const riwayat: RiwayatStatus[] = (data ?? []).map((x: any) => ({
      id: x.id,
      klaimId: x.klaim_id,
      status: x.status,
      olehId: x.oleh_id,
      olehNama: x.oleh_nama,
      pada: x.pada,
      alasan: x.alasan,
    }));
    return laporanDari(klaim, riwayat);
  },
  async dataInsight(user) {
    const db = await supabaseServer();
    const [{ klaim, ctx }, r] = await Promise.all([
      muat(db),
      db.from("riwayat_status").select("id, klaim_id, status, oleh_id, oleh_nama, pada, alasan"),
    ]);
    const riwayat: RiwayatStatus[] = (r.data ?? []).map((x: any) => ({
      id: x.id,
      klaimId: x.klaim_id,
      status: x.status,
      olehId: x.oleh_id,
      olehNama: x.oleh_nama,
      pada: x.pada,
      alasan: x.alasan,
    }));
    return dataInsightDari(klaim, riwayat, user, ctx);
  },
  async urlLampiran(_user, l) {
    if (!l.path) return null;
    const db = await supabaseServer();
    const { data } = await db.storage.from("lampiran").createSignedUrl(l.path, 300);
    return data?.signedUrl ?? null;
  },
};
