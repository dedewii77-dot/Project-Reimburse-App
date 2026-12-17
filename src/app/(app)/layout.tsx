import type { ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { wajibMasuk } from "@/lib/auth";
import { repo } from "@/lib/data";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await wajibMasuk();
  const perluTindakan = await repo.jumlahPerluTindakan(user);
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar peran={user.peran} perluTindakan={user.peran === "karyawan" ? 0 : perluTindakan} />
      <div className="min-w-0 flex-1">
        <div className="relative isolate overflow-hidden">
          <div aria-hidden className="absolute -top-40 left-1/3 -z-10 h-72 w-[60rem] rounded-full bg-brand-100/60 blur-3xl" />
          <main className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-8 sm:py-7">
            <Topbar user={user} perluTindakan={perluTindakan} />
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
