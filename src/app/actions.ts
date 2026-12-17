"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DEMO_COOKIE, ambilUser } from "@/lib/auth";
import { KATEGORI, KEBIJAKAN } from "@/lib/config";
import { repo } from "@/lib/data";
import type { Aksi, FileUnggah } from "@/lib/data/types";
import { isDemo, supabaseServer } from "@/lib/supabase/server";
import { AKSI_BUTUH_ALASAN } from "@/lib/workflow";

export interface StateAksi {
  error?: string;
  galatField?: Record<string, string>;
}

/* ------------------------------------------------------------ sesi */
export async function masukDemo(formData: FormData) {
  if (!isDemo) redirect("/masuk");
  const id = String(formData.get("id") ?? "");
  const profil = await repo.profilById(id);
  if (!profil) redirect("/masuk");
  (await cookies()).set(DEMO_COOKIE, profil.id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/beranda");
}

export async function masuk(_: StateAksi, formData: FormData): Promise<StateAksi> {
  if (isDemo) return { error: "Mode demo: pilih salah satu akun demo." };
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };
  const db = await supabaseServer();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500) {
      return { error: "Tidak dapat menghubungi server autentikasi. Coba lagi sebentar." };
    }
    return { error: "Email atau kata sandi salah." };
  }
  redirect("/beranda");
}

export async function keluar() {
  if (isDemo) (await cookies()).delete(DEMO_COOKIE);
  else await (await supabaseServer()).auth.signOut();
  redirect("/");
}

/* ------------------------------------------------------------ berkas */
async function bacaBerkas(formData: FormData, wajib: boolean): Promise<{ files: FileUnggah[]; error?: string }> {
  const raw = formData.getAll("lampiran").filter((f): f is File => f instanceof File && f.size > 0);
  if (wajib && raw.length === 0) return { files: [], error: "Lampiran bukti wajib diunggah." };
  if (raw.length > KEBIJAKAN.maksJumlahLampiran) {
    return { files: [], error: `Maksimal ${KEBIJAKAN.maksJumlahLampiran} lampiran.` };
  }
  const files: FileUnggah[] = [];
  for (const f of raw) {
    if (!(KEBIJAKAN.tipeLampiran as readonly string[]).includes(f.type)) {
      return { files: [], error: `${f.name}: hanya JPG, PNG, atau PDF.` };
    }
    if (f.size > KEBIJAKAN.maksUkuranLampiranMB * 1024 * 1024) {
      return { files: [], error: `${f.name}: maksimal ${KEBIJAKAN.maksUkuranLampiranMB} MB per berkas.` };
    }
    files.push({ nama: f.name, tipe: f.type, ukuran: f.size, data: await f.arrayBuffer() });
  }
  return { files };
}

/* ------------------------------------------------------------ klaim */
const skemaKlaim = z.object({
  tanggalPengeluaran: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pengeluaran wajib diisi."),
  kategori: z.enum(KATEGORI.map((k) => k.kode) as [string, ...string[]], { message: "Pilih kategori." }),
  nominal: z.coerce.number({ message: "Nominal wajib diisi." }).int("Nominal harus bilangan bulat.").positive("Nominal harus lebih dari 0."),
  tujuan: z.string().trim().min(3, "Tujuan minimal 3 karakter.").max(500, "Tujuan maksimal 500 karakter."),
});

export async function buatKlaim(_: StateAksi, formData: FormData): Promise<StateAksi> {
  const user = await ambilUser();
  if (!user) redirect("/masuk");

  const parsed = skemaKlaim.safeParse({
    tanggalPengeluaran: formData.get("tanggalPengeluaran"),
    kategori: formData.get("kategori"),
    nominal: String(formData.get("nominal") ?? "").replace(/\D/g, ""),
    tujuan: formData.get("tujuan"),
  });
  if (!parsed.success) {
    const galatField: Record<string, string> = {};
    parsed.error.issues.forEach((i) => (galatField[String(i.path[0])] ??= i.message));
    return { galatField, error: "Periksa kembali isian yang ditandai." };
  }
  if (new Date(parsed.data.tanggalPengeluaran) > new Date()) {
    return { galatField: { tanggalPengeluaran: "Tanggal tidak boleh di masa depan." }, error: "Periksa kembali isian yang ditandai." };
  }
  const { files, error } = await bacaBerkas(formData, true);
  if (error) return { galatField: { lampiran: error }, error };

  let id: string;
  try {
    ({ id } = await repo.buatKlaim(user, parsed.data, files));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengirim pengajuan." };
  }
  revalidatePath("/", "layout");
  redirect(`/pengajuan/${id}?baru=1`);
}

const AKSI: Aksi[] = ["setujui", "minta_perbaikan", "tolak", "bayar", "ajukan_ulang"];

export async function ubahStatus(_: StateAksi, formData: FormData): Promise<StateAksi> {
  const user = await ambilUser();
  if (!user) redirect("/masuk");
  const id = String(formData.get("id") ?? "");
  const aksi = String(formData.get("aksi") ?? "") as Aksi;
  if (!AKSI.includes(aksi)) return { error: "Aksi tidak dikenal." };

  const alasan = String(formData.get("alasan") ?? "").trim();
  if (AKSI_BUTUH_ALASAN.includes(aksi) && alasan.length < 3) {
    return { error: "Alasan wajib diisi (minimal 3 karakter)." };
  }
  const tanggalBayar = String(formData.get("tanggalBayar") ?? "");
  if (aksi === "bayar" && !/^\d{4}-\d{2}-\d{2}$/.test(tanggalBayar)) {
    return { error: "Tanggal bayar wajib diisi." };
  }
  const { files, error } = aksi === "ajukan_ulang" ? await bacaBerkas(formData, false) : { files: [], error: undefined };
  if (error) return { error };

  try {
    await repo.ubahStatus(user, id, aksi, { alasan: alasan || undefined, tanggalBayar: tanggalBayar || undefined, files });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal memproses." };
  }
  revalidatePath("/", "layout");
  redirect(`/pengajuan/${id}?ok=${aksi}`);
}
