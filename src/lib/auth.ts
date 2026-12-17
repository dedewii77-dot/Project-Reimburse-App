import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { repo } from "./data";
import { isDemo, supabaseServer } from "./supabase/server";
import type { Peran, Profil } from "./data/types";

export const DEMO_COOKIE = "demo_user";

export const ambilUser = cache(async (): Promise<Profil | null> => {
  if (isDemo) {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    return id ? repo.profilById(id) : null;
  }
  const db = await supabaseServer();
  const { data } = await db.auth.getUser();
  return data.user ? repo.profilById(data.user.id) : null;
});

export async function wajibMasuk(peran?: Peran[]): Promise<Profil> {
  const user = await ambilUser();
  if (!user) redirect("/masuk");
  if (peran && !peran.includes(user.peran)) redirect("/beranda");
  return user;
}
