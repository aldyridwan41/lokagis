/**
 * Dapatkan Leaflet PathOptions untuk style polygon berdasarkan
 * data statistik yang sudah digabungkan ke feature.properties.stats.
 */

import L from "leaflet";
import { getColor } from "./classify-density";

export type ColorField = "kepadatan" | "market" | "umkm";

/**
 * Style default untuk polygon (kecamatan / kelurahan) berdasarkan field statistik.
 */
export function getRegionStyle(
  stats: Record<string, number | string> | null | undefined,
  field: ColorField = "kepadatan",
  isKelurahan = false
): L.PathOptions {
  const base: L.PathOptions = {
    weight: isKelurahan ? 0.8 : 1.5,
    opacity: isKelurahan ? 0.5 : 0.8,
    color: "rgba(255,255,255,0.12)",
    fillOpacity: isKelurahan ? 0.25 : 0.35,
  };

  if (!stats) {
    return {
      ...base,
      fillColor: "#404040",
      fillOpacity: isKelurahan ? 0.12 : 0.15,
    };
  }

  // Cari field numerik yang sesuai
  let value: number | undefined;

  if (field === "kepadatan") {
    value = stats.kepadatan_jiwa_per_km2 as number | undefined;
  } else if (field === "market") {
    value = stats.indeks_potensi_pasar as number | undefined;
  } else if (field === "umkm") {
    value = stats.umkm_total as number | undefined;
  }

  if (value === undefined || value === null) {
    return { ...base, fillColor: "#404040", fillOpacity: 0.15 };
  }

  return {
    ...base,
    fillColor: getColor(field, value),
  };
}

/**
 * Style highlight saat hover/selected.
 */
export function getHighlightStyle(): L.PathOptions {
  return {
    weight: 2.5,
    color: "rgba(255,255,255,0.5)",
    fillOpacity: 0.5,
  };
}
