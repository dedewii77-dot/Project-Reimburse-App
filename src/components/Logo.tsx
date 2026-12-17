import Image from "next/image";
import Link from "next/link";

/** Logo: lambang struk (dipotong dari ikon teal) + nama. Varian putih untuk latar teal. */
export function Logo({
  varian = "teal",
  tumpuk = false,
  ukuran = 36,
  href = "/",
}: {
  varian?: "teal" | "putih";
  tumpuk?: boolean;
  ukuran?: number;
  href?: string | null;
}) {
  const isi = (
    <span className={`inline-flex items-center gap-2.5 ${tumpuk ? "flex-col gap-2" : ""}`}>
      <Image
        src={`/assets/brand/logo-mark-${varian === "putih" ? "white" : "teal"}.png`}
        alt=""
        width={ukuran}
        height={Math.round(ukuran * 0.95)}
        priority
      />
      <span
        className={`text-xl font-extrabold tracking-tight ${varian === "putih" ? "text-white" : "text-brand-700"}`}
      >
        MyReimburse
      </span>
    </span>
  );
  return href ? (
    <Link href={href} aria-label="MyReimburse, ke beranda">
      {isi}
    </Link>
  ) : (
    isi
  );
}
