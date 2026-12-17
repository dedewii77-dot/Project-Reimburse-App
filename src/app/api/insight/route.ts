import { NextResponse } from "next/server";
import { ambilUser } from "@/lib/auth";
import { repo } from "@/lib/data";
import { GalatInsight, adaKunciGemini, buatInsight, type HasilInsight } from "@/lib/ai/gemini";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const JENDELA_MS = 10 * 60_000;
const MAKS_PER_JENDELA = 5;
const JEDA_MS = 15_000;
const CACHE_MS = 5 * 60_000;

/** Pembatas laju per pengguna, di memori instans (cukup menahan klik berulang; bukan pengaman biaya mutlak). */
const pemakaian = new Map<string, number[]>();
const cache = new Map<string, { sampai: number; hasil: HasilInsight }>();

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

export async function POST(req: Request) {
  // Hanya dari halaman aplikasi sendiri (pertahanan CSRF tambahan; cookie sesi juga SameSite).
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return json({ error: "Permintaan ditolak." }, 403);

  const user = await ambilUser();
  if (!user) return json({ error: "Silakan masuk terlebih dahulu." }, 401);

  if (!adaKunciGemini()) {
    return json({ error: "Fitur insight AI belum aktif: kunci API Gemini belum dipasang oleh admin." }, 503);
  }

  const sekarang = Date.now();
  const riwayat = (pemakaian.get(user.id) ?? []).filter((t) => sekarang - t < JENDELA_MS);
  const terakhir = riwayat[riwayat.length - 1];
  if (terakhir && sekarang - terakhir < JEDA_MS) {
    return json({ error: "Tunggu beberapa detik sebelum meminta insight lagi." }, 429, { "Retry-After": "15" });
  }
  if (riwayat.length >= MAKS_PER_JENDELA) {
    return json({ error: "Batas permintaan tercapai. Coba lagi dalam beberapa menit." }, 429, { "Retry-After": "300" });
  }

  try {
    // Data diambil lewat sesi pengguna sendiri, jadi RLS tetap berlaku.
    const data = await repo.dataInsight(user);
    if (data.jumlahKlaim === 0) {
      return json({ hasil: { ringkasan: "Belum ada pengajuan yang bisa dianalisis.", temuan: [], saran: ["Buat pengajuan pertama agar insight bisa dihitung."] }, dibuat: new Date().toISOString() });
    }
    const kunciCache = `${user.id}:${JSON.stringify(data)}`;
    const ada = cache.get(kunciCache);
    if (ada && ada.sampai > sekarang) return json({ hasil: ada.hasil, dibuat: new Date(ada.sampai - CACHE_MS).toISOString(), dariCache: true });

    pemakaian.set(user.id, [...riwayat, sekarang]);
    const hasil = await buatInsight(data);
    cache.set(kunciCache, { sampai: sekarang + CACHE_MS, hasil });
    if (cache.size > 200) cache.delete(cache.keys().next().value as string);
    return json({ hasil, dibuat: new Date().toISOString() });
  } catch (e) {
    if (e instanceof GalatInsight) {
      const peta: Record<GalatInsight["kode"], [number, string]> = {
        tidak_dikonfigurasi: [503, "Fitur insight AI belum aktif."],
        batas_penyedia: [503, "Layanan AI sedang sibuk atau kuotanya habis. Coba lagi nanti."],
        waktu_habis: [504, "AI terlalu lama menjawab. Coba lagi."],
        format: [502, "Jawaban AI tidak bisa dipakai. Coba lagi."],
        gagal: [502, "Gagal menghubungi layanan AI. Coba lagi nanti."],
      };
      const [status, pesan] = peta[e.kode];
      return json({ error: pesan }, status);
    }
    return json({ error: "Terjadi kesalahan saat menyiapkan data insight." }, 500);
  }
}
