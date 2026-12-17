import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
// Uji asap migrasi + RLS + RPC di Postgres in-memory (PGlite) dengan stub skema auth/storage Supabase.
// Jalankan: npm run test:sql
const MIG = fileURLToPath(new URL("../migrations/20261217000000_init_myreimburse.sql", import.meta.url));
const db = new PGlite();
// stub Supabase: roles, auth schema, storage schema
await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql as $$ select string_to_array(n,'/') $$;
grant usage on schema auth, storage, public to authenticated, anon; grant select, insert on storage.objects to authenticated;
`);
const sql = fs.readFileSync(MIG,"utf8");
await db.exec(sql);
console.log("migrasi OK");
const as = async (uid, q, p=[]) => { await db.exec(`set role authenticated; select set_config('request.uid','${uid}',false)`); try { return await db.query(q,p); } finally { await db.exec("reset role"); } };
const ins = async (e) => (await db.query("insert into auth.users(email) values ($1) returning id",[e])).rows[0].id;
const dewi = await ins("dewi@x.test"), andi = await ins("andi@x.test"), budi = await ins("budi@x.test"), rina = await ins("rina@x.test");
await db.query("update public.profil set peran='atasan' where id=$1",[budi]);
await db.query("update public.profil set peran='finance' where id=$1",[rina]);
await db.query("update public.profil set atasan_id=$1 where id in ($2,$3)",[budi,dewi,andi]);
const kid = "11111111-1111-4111-8111-111111111111";
const att = [{path:`${dewi}/${kid}/a.png`,nama:"a.png",tipe:"image/png",ukuran:100}];
const t = async (name, fn, expectErr) => { try { const r = await fn(); console.log(expectErr?"GAGAL (harusnya error)":"ok", name, r??""); } catch(e){ console.log(expectErr?"ok (ditolak)":"GAGAL", name, "-", e.message); } };
await t("buat tanpa lampiran", ()=>as(dewi,"select public.buat_klaim($1,'2026-12-01','transport',100000,'tes tes','[]')",[kid]), true);
await t("buat klaim", async()=> (await as(dewi,"select public.buat_klaim($1,'2026-12-01','transport',100000,'tes tes',$2::jsonb)",[kid,JSON.stringify(att)])).rows.length);
await t("insert langsung ditolak", ()=>as(dewi,"insert into public.klaim(pengaju_id,tanggal_pengeluaran,kategori_kode,nominal,tujuan) values ($1,'2026-12-01','transport',1,'abc')",[dewi]), true);
console.log("nomor:", (await db.query("select nomor,status from public.klaim")).rows);
console.log("andi lihat:", (await as(andi,"select count(*)::int c from public.klaim")).rows[0].c, "| dewi:", (await as(dewi,"select count(*)::int c from public.klaim")).rows[0].c, "| budi:", (await as(budi,"select count(*)::int c from public.klaim")).rows[0].c, "| rina:", (await as(rina,"select count(*)::int c from public.klaim")).rows[0].c);
console.log("andi lihat lampiran:", (await as(andi,"select count(*)::int c from public.lampiran")).rows[0].c, "riwayat budi:", (await as(budi,"select count(*)::int c from public.riwayat_status")).rows[0].c);
await t("dewi setujui sendiri", ()=>as(dewi,"select public.ubah_status_klaim($1,'setujui')",[kid]), true);
await t("andi (bukan atasan) setujui", ()=>as(andi,"select public.ubah_status_klaim($1,'setujui')",[kid]), true);
await t("rina bayar sebelum disetujui", ()=>as(rina,"select public.ubah_status_klaim($1,'bayar',null,'2026-12-10')",[kid]), true);
await t("budi tolak tanpa alasan", ()=>as(budi,"select public.ubah_status_klaim($1,'tolak')",[kid]), true);
await t("budi setujui", ()=>as(budi,"select public.ubah_status_klaim($1,'setujui')",[kid]));
await t("budi bayar (bukan finance)", ()=>as(budi,"select public.ubah_status_klaim($1,'bayar',null,'2026-12-10')",[kid]), true);
await t("rina bayar tgl depan", ()=>as(rina,"select public.ubah_status_klaim($1,'bayar',null,'2999-01-01')",[kid]), true);
await t("rina bayar", ()=>as(rina,"select public.ubah_status_klaim($1,'bayar',null,'2026-12-10')",[kid]));
console.log("riwayat:", (await db.query("select status, oleh_nama, alasan from public.riwayat_status order by pada, status")).rows);
await t("update langsung klaim ditolak (tak ada hak)", ()=>as(dewi,"update public.klaim set status='dibayar'",[]), true);
await t("ubah peran sendiri (tak ada hak)", ()=>as(dewi,"update public.profil set peran='finance'",[]), true);
await t("anon rpc", async()=>{ await db.exec("set role anon"); try { await db.query("select public.buat_klaim(gen_random_uuid(),'2026-12-01','transport',1,'abc','[]')"); } finally { await db.exec("reset role"); } }, true);
// perbaikan lalu ajukan ulang
const k2="22222222-2222-4222-8222-222222222222";
await as(andi,"select public.buat_klaim($1,'2026-12-01','konsumsi',50000,'rapat',$2::jsonb)",[k2,JSON.stringify([{path:`${andi}/${k2}/b.png`,nama:"b.png",tipe:"image/png",ukuran:5}])]);
await as(budi,"select public.ubah_status_klaim($1,'minta_perbaikan','foto buram')",[k2]);
await t("andi ajukan ulang", ()=>as(andi,"select public.ubah_status_klaim($1,'ajukan_ulang','sudah diperbaiki')",[k2]));
console.log("status k2:", (await db.query("select status from public.klaim where id=$1",[k2])).rows[0].status);
// storage policy
await t("unduh storage punya orang lain", async()=>{ await db.query("insert into storage.objects(bucket_id,name) values ('lampiran',$1)",[`${dewi}/${kid}/a.png`]); return (await as(andi,"select count(*)::int c from storage.objects")).rows[0].c; });
console.log("budi lihat obj:", (await as(budi,"select count(*)::int c from storage.objects")).rows[0].c, "dewi:", (await as(dewi,"select count(*)::int c from storage.objects")).rows[0].c);
