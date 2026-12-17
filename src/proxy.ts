import type { NextRequest } from "next/server";
import { perbaruiSesi } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return perbaruiSesi(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|assets/|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico)$).*)"],
};
