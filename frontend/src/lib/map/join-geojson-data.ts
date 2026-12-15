/**
 * Gabungkan data statistik (CSV/JSON) ke dalam GeoJSON features
 * berdasarkan nama kecamatan atau nama kelurahan.
 *
 * Alur:
 *   GeoJSON feature.properties.NAME_3   ←→   CSV column "nama"
 *   GeoJSON feature.properties.NAME_4   ←→   CSV column "nama"
 */

export interface StatsRow {
  kode: string;
  nama: string;
  [key: string]: string | number;
}

/**
 * Parse CSV text (dari PapaParse) menjadi array StatsRow
 */
export function parseStatsData(rows: Record<string, string>[]): StatsRow[] {
  return rows.map((row) => {
    const parsed: StatsRow = { kode: row.kode || "", nama: row.nama || "" };
    for (const [key, val] of Object.entries(row)) {
      if (key === "kode" || key === "nama") continue;
      const num = Number(val);
      parsed[key] = isNaN(num) ? val : num;
    }
    return parsed;
  });
}

/**
 * Gabungkan statistik ke dalam setiap feature GeoJSON.
 * Mencocokkan berdasarkan:
 *   - Kecamatan: f.properties.NAME_3 === stats.nama
 *   - Kelurahan: f.properties.NAME_4 === stats.nama
 *
 * Mutasi: menambahkan field `stats` pada setiap feature.properties.
 */
export function joinStatsToGeoJSON(
  features: GeoJSON.Feature[],
  stats: StatsRow[],
  matchKey: "NAME_3" | "NAME_4"
): GeoJSON.Feature[] {
  const statsMap = new Map<string, StatsRow>();
  for (const s of stats) {
    statsMap.set(s.nama, s);
  }

  return features.map((f) => {
    const name = f.properties?.[matchKey] as string | undefined;
    const matched = name ? statsMap.get(name) : undefined;

    return {
      ...f,
      properties: {
        ...f.properties,
        stats: matched ?? null,
      },
    };
  });
}

/**
 * Gabungkan statistik kecamatan ke dalam features
 */
export function joinKecamatanStats(
  features: GeoJSON.Feature[],
  stats: StatsRow[]
): GeoJSON.Feature[] {
  return joinStatsToGeoJSON(features, stats, "NAME_3");
}

/**
 * Gabungkan statistik kelurahan ke dalam features
 */
export function joinKelurahanStats(
  features: GeoJSON.Feature[],
  stats: StatsRow[]
): GeoJSON.Feature[] {
  return joinStatsToGeoJSON(features, stats, "NAME_4");
}
