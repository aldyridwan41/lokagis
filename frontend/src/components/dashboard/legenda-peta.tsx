"use client";

import type { MarketPotentialClass } from "@/lib/types/analisis-pasar";

const KONFIG_LEGENDA: { kelas: MarketPotentialClass; label: string; warna: string }[] = [
  { kelas: "tinggi", label: "Potensi Tinggi", warna: "#22c55e" },
  { kelas: "sedang", label: "Potensi Sedang", warna: "#eab308" },
  { kelas: "rendah", label: "Potensi Rendah", warna: "#ef4444" },
];

export const WARNA_KELAS: Record<MarketPotentialClass, string> = {
  tinggi: "#22c55e",
  sedang: "#eab308",
  rendah: "#ef4444",
};

export const LABEL_KELAS: Record<MarketPotentialClass, string> = {
  tinggi: "Potensi Tinggi",
  sedang: "Potensi Sedang",
  rendah: "Potensi Rendah",
};

export function LegendaPeta({ visible = true }: { visible?: boolean }) {
  if (!visible) return null;

  return (
    <div className="absolute bottom-5 right-5 z-[1000]">
      <div className="bg-black/65 backdrop-blur-xl border border-white/10 rounded-[14px] px-4 py-3.5 shadow-xl">
        <p className="mb-2.5 text-[11px] font-semibold text-white/85 uppercase tracking-wider">
          Potensi Pasar
        </p>
        <div className="space-y-1.5">
          {KONFIG_LEGENDA.map(({ kelas, label, warna }) => (
            <div key={kelas} className="flex items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-sm border border-white/10"
                style={{ backgroundColor: warna }}
              />
              <span className="text-[10px] text-white/60">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
