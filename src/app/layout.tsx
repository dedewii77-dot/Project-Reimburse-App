import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "MyReimburse: reimbursement kantor yang jelas dan cepat", template: "%s | MyReimburse" },
  description: "Ajukan, setujui, dan bayar reimbursement kantor dalam satu alur. Status selalu terlihat, bukti tersimpan aman.",
  icons: {
    icon: [
      { url: "/assets/brand/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/brand/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/assets/brand/apple-touch-icon.png",
  },
};

export const viewport: Viewport = { themeColor: "#0d807d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
