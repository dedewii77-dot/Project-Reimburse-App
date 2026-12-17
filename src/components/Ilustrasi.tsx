import Image from "next/image";

const UKURAN = {
  ajukan: [329, 272],
  setujui: [342, 254],
  bayar: [333, 252],
  kosong: [278, 258],
  berhasil: [312, 273],
  galat: [307, 242],
} as const;

export type NamaIlustrasi = keyof typeof UKURAN;

export function Ilustrasi({ nama, alt = "", className = "", lebar }: { nama: NamaIlustrasi; alt?: string; className?: string; lebar?: number }) {
  const [w, h] = UKURAN[nama];
  return (
    <Image
      src={`/assets/illustrations/${nama}.webp`}
      alt={alt}
      width={w}
      height={h}
      className={`h-auto ${className}`}
      style={lebar ? { width: lebar } : undefined}
    />
  );
}
