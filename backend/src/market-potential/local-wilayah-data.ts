import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KECAMATAN_DATA, type KecamatanSeedItem } from "./kecamatan-dataset.js";
import type { DataIndikator } from "./wilayah-data.service.js";

let cachedData: DataIndikator[] | null = null;

export function getLocalKecamatanData(): DataIndikator[] {
  if (cachedData) return cachedData;

  const dataDir = resolveDataDirectory();
  const kecamatanGeo = dataDir
    ? readGeoJson(path.join(dataDir, "Kota Makassar-KECAMATAN.geojson"))
    : null;
  const kelurahanGeo = dataDir
    ? readGeoJson(path.join(dataDir, "Kota-Makassar-KEL_DESA.geojson"))
    : null;

  cachedData = KECAMATAN_DATA.map((item) => ({
    id: `local-${slugify(item.nama)}`,
    nama: item.nama,
    kepadatanPenduduk: hitungKepadatan(item),
    jumlahUmkmKuliner: item.umkmCount,
    poi: item.poiCount,
    aksesibilitas: item.aksesibilitas,
    geojsonWilayah: susunFeatureCollection(item, kecamatanGeo, kelurahanGeo),
  }));

  return cachedData;
}

export function findLocalKecamatan(idOrName: string): DataIndikator | null {
  const target = normalize(idOrName);
  return (
    getLocalKecamatanData().find(
      (kecamatan) =>
        kecamatan.id === idOrName || normalize(kecamatan.nama) === target,
    ) ?? null
  );
}

function hitungKepadatan(item: KecamatanSeedItem): number {
  if (!item.jumlahPenduduk || !item.luasWilayahKm2) return 0;
  return Math.round(item.jumlahPenduduk / item.luasWilayahKm2);
}

function susunFeatureCollection(
  item: KecamatanSeedItem,
  kecamatanGeo: GeoJson | null,
  kelurahanGeo: GeoJson | null,
): unknown {
  const target = normalize(item.nama);

  const kecamatanFeature = kecamatanGeo?.features?.find((feature) => {
    const properties = feature.properties ?? {};
    const name = properties.kecamatan ?? properties.NAME_3 ?? properties.nama ?? "";
    return normalize(String(name).replace(/^kecamatan\s+/i, "")) === target;
  });

  if (kecamatanFeature) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            ...kecamatanFeature.properties,
            kecamatan: item.nama,
            NAME_3: item.nama,
          },
          geometry: kecamatanFeature.geometry,
        },
      ],
    };
  }

  const kelurahanFeatures = (kelurahanGeo?.features ?? []).filter(
    (feature) => normalize(String(feature.properties?.kecamatan ?? "")) === target,
  );

  if (kelurahanFeatures.length === 0) return null;

  const polygons: unknown[] = [];
  for (const feature of kelurahanFeatures) {
    const geometry = feature.geometry;
    if (geometry?.type === "Polygon") {
      polygons.push(geometry.coordinates);
    } else if (geometry?.type === "MultiPolygon") {
      polygons.push(...geometry.coordinates);
    }
  }

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          kecamatan: item.nama,
          NAME_3: item.nama,
        },
        geometry: {
          type: "MultiPolygon",
          coordinates: polygons,
        },
      },
    ],
  };
}

interface GeoJsonFeature {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: any };
}

interface GeoJson {
  features?: GeoJsonFeature[];
}

function readGeoJson(filePath: string): GeoJson | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as GeoJson;
  } catch {
    return null;
  }
}

function resolveDataDirectory(): string | null {
  const starts = [path.dirname(fileURLToPath(import.meta.url)), process.cwd()];

  for (const start of starts) {
    let directory = start;
    for (let depth = 0; depth < 7; depth += 1) {
      const candidate = path.join(directory, "frontend", "public", "data");
      if (
        fs.existsSync(
          path.join(candidate, "Kota Makassar-KECAMATAN.geojson"),
        )
      ) {
        return candidate;
      }

      const parent = path.dirname(directory);
      if (parent === directory) break;
      directory = parent;
    }
  }

  return null;
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}
