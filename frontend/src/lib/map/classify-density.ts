/**
 * Klasifikasi tingkat kepadatan dan potensi pasar.
 *
 * Data statistik yang digunakan bersifat sementara (mock).
 * Ganti dengan data resmi BPS Kota Makassar untuk produksi.
 * Sumber: https://makassarkota.bps.go.id
 */

export type DensityLevel = "rendah" | "sedang" | "tinggi";
export type MarketLevel = "rendah" | "sedang" | "tinggi";

/** Threshold kepadatan penduduk (jiwa/km2) */
export const DENSITY_THRESHOLDS = {
  rendah: [0, 5000],
  sedang: [5000, 12000],
  tinggi: [12000, Infinity],
} as const;

/** Threshold indeks potensi pasar (0-100 Equal Interval) */
export const MARKET_THRESHOLDS = {
  rendah: [0, 33.33],
  sedang: [33.33, 66.67],
  tinggi: [66.67, 100],
} as const;

export const DENSITY_COLORS: Record<DensityLevel, string> = {
  rendah: "#22c55e",
  sedang: "#eab308",
  tinggi: "#ef4444",
};

export const MARKET_COLORS: Record<MarketLevel, string> = {
  rendah: "#ef4444",
  sedang: "#f59e0b",
  tinggi: "#10b981",
};

export const DENSITY_LABELS: Record<DensityLevel, string> = {
  rendah: "Rendah",
  sedang: "Sedang",
  tinggi: "Tinggi",
};

export const MARKET_LABELS: Record<MarketLevel, string> = {
  rendah: "Potensi Rendah",
  sedang: "Potensi Sedang",
  tinggi: "Potensi Tinggi",
};

/** Tentukan level kepadatan berdasarkan nilai jiwa/km2 */
export function classifyDensity(kepadatan: number): DensityLevel {
  if (kepadatan < DENSITY_THRESHOLDS.sedang[0]) return "rendah";
  if (kepadatan < DENSITY_THRESHOLDS.tinggi[0]) return "sedang";
  return "tinggi";
}

/** Tentukan level potensi pasar berdasarkan indeks 0-100 Equal Interval */
export function classifyMarket(indeks: number): MarketLevel {
  if (indeks <= 33.33) return "rendah";
  if (indeks <= 66.67) return "sedang";
  return "tinggi";
}

/** Dapatkan warna berdasarkan field dan nilai */
export function getColor(
  field: "kepadatan" | "market" | "umkm",
  value: number
): string {
  switch (field) {
    case "kepadatan":
      return DENSITY_COLORS[classifyDensity(value)];
    case "market":
      return MARKET_COLORS[classifyMarket(value)];
    case "umkm":
      if (value < 500) return DENSITY_COLORS.rendah;
      if (value < 900) return DENSITY_COLORS.sedang;
      return DENSITY_COLORS.tinggi;
  }
}

/** Dapatkan label tingkat */
export function getLevelLabel(
  field: "kepadatan" | "market" | "umkm",
  value: number
): string {
  switch (field) {
    case "kepadatan":
      return DENSITY_LABELS[classifyDensity(value)];
    case "market":
      return MARKET_LABELS[classifyMarket(value)];
    case "umkm":
      if (value < 500) return "Rendah";
      if (value < 900) return "Sedang";
      return "Tinggi";
  }
}
