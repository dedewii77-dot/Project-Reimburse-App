"use server";

import { cookies, headers } from "next/headers";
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
  pesan?: string;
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

/**
 * Pendaftaran mandiri. Akun baru selalu berperan "karyawan" (ditegakkan trigger di database).
 * Opsional: SIGNUP_ALLOWED_DOMAINS="kantor.co.id,contoh.com" membatasi domain email yang boleh mendaftar.
 */
export async function daftar(_: StateAksi, formData: FormData): Promise<StateAksi> {
  if (isDemo) return { error: "Mode demo: pendaftaran tidak tersedia. Pilih salah satu akun demo di halaman masuk." };
  const nama = String(formData.get("nama") ?? "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ulang = String(formData.get("ulang") ?? "");
  if (nama.length < 2 || nama.length > 80) return { error: "Nama lengkap 2 sampai 80 karakter." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Format email tidak valid." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (password !== ulang) return { error: "Konfirmasi kata sandi tidak sama." };
  const domains = (process.env.SIGNUP_ALLOWED_DOMAINS ?? "").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  if (domains.length && !domains.includes(email.split("@")[1])) {
    return { error: `Pendaftaran hanya untuk email dengan domain: ${domains.join(", ")}.` };
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const db = await supabaseServer();
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { nama }, emailRedirectTo: host ? `${proto}://${host}/masuk` : undefined },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") return { error: "Email ini sudah terdaftar. Silakan masuk." };
    if (error.code === "email_address_invalid") return { error: "Alamat email ini tidak diterima. Gunakan email aktif milik Anda." };
    if (error.code === "signup_disabled") return { error: "Pendaftaran sedang ditutup. Hubungi admin." };
    if (error.code === "weak_password") return { error: "Kata sandi terlalu lemah. Gunakan campuran huruf dan angka." };
    if (error.code === "over_email_send_rate_limit" || error.status === 429) return { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." };
    return { error: "Pendaftaran gagal. Coba lagi sebentar." };
  }
  if (data.session) redirect("/beranda");
  // Supabase menyamarkan email yang sudah terdaftar: identities kosong
  if (data.user && data.user.identities?.length === 0) return { error: "Email ini sudah terdaftar. Silakan masuk." };
  return { pesan: "Pendaftaran berhasil. Kami mengirim email konfirmasi, buka tautannya lalu masuk." };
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
