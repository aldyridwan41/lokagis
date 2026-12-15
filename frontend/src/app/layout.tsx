import type { Metadata } from "next";
import { Inter, Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-serif",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "LokaGIS | Visualisasi Spasial Potensi Pasar UMKM Kuliner Makassar",
  description:
    "LokaGIS membantu pelaku UMKM kuliner di Kota Makassar memahami potensi pasar wilayah melalui visualisasi spasial pada peta interaktif, data kepadatan penduduk, dan penjelasan yang mudah dipahami.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${fraunces.variable} ${plusJakarta.variable} antialiased selection:bg-white/20`}
    >
      <body className="bg-[#050507] text-white min-h-screen relative overflow-x-hidden">
        {children}
        <Toaster
          position="top-center"
          richColors
          theme="dark"
          toastOptions={{
            style: {
              background: "#171717",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#fafafa",
            },
          }}
        />
      </body>
    </html>
  );
}
