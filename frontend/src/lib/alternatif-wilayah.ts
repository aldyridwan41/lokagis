export type KelasPotensi = "rendah" | "sedang" | "tinggi";

export interface WilayahPotensiLike {
  id: string;
  nama: string;
  kelas: KelasPotensi;
  skor: number;
  rank?: number;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeoJsonFeatureLike {
  type?: string;
  properties?: Record<string, unknown> | null;
  geometry?: {
    type?: string;
    coordinates?: unknown;
  } | null;
}

export interface GeoJsonCollectionLike {
  features?: GeoJsonFeatureLike[] | null;
}

export interface AlternatifWilayahItem {
  wilayah: WilayahPotensiLike;
  jarakKm: number;
  alasan: string;
}

const EARTH_RADIUS_KM = 6371.0088;
const MAX_ALTERNATIVES = 3;

type Position = [number, number];

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1])
  );
}

function ringAreaAndCentroid(ring: unknown): {
  area: number;
  centroid: Position;
} | null {
  if (!Array.isArray(ring)) return null;

  const points = ring.filter(isPosition);
  if (points.length < 3) return null;

  const origin = points[0];
  let twiceArea = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < points.length; i += 1) {
    const x1 = points[i][0] - origin[0];
    const y1 = points[i][1] - origin[1];
    const x2 = points[(i + 1) % points.length][0] - origin[0];
    const y2 = points[(i + 1) % points.length][1] - origin[1];
    const cross = x1 * y2 - x2 * y1;
    twiceArea += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }

  if (Math.abs(twiceArea) < 1e-12) {
    const avgLon =
      points.reduce((total, point) => total + point[0], 0) / points.length;
    const avgLat =
      points.reduce((total, point) => total + point[1], 0) / points.length;
    return {
      area: 0,
      centroid: [avgLon, avgLat],
    };
  }

  return {
    area: Math.abs(twiceArea) / 2,
    centroid: [
      origin[0] + cx / (3 * twiceArea),
      origin[1] + cy / (3 * twiceArea),
    ],
  };
}

function polygonCentroid(rings: unknown): {
  area: number;
  centroid: Position;
} | null {
  if (!Array.isArray(rings) || rings.length === 0) return null;

  const outer = ringAreaAndCentroid(rings[0]);
  if (!outer) return null;

  let totalArea = outer.area;
  let weightedLon = outer.centroid[0] * outer.area;
  let weightedLat = outer.centroid[1] * outer.area;

  for (let i = 1; i < rings.length; i += 1) {
    const hole = ringAreaAndCentroid(rings[i]);
    if (!hole) continue;
    totalArea -= hole.area;
    weightedLon -= hole.centroid[0] * hole.area;
    weightedLat -= hole.centroid[1] * hole.area;
  }

  if (totalArea > 1e-12) {
    return {
      area: totalArea,
      centroid: [weightedLon / totalArea, weightedLat / totalArea],
    };
  }

  return outer;
}

export function getRepresentativePoint(
  geometry: GeoJsonFeatureLike["geometry"],
): GeoPoint | null {
  if (!geometry || !geometry.coordinates) return null;

  if (geometry.type === "Polygon") {
    const polygon = polygonCentroid(geometry.coordinates);
    if (!polygon) return null;
    return {
      latitude: polygon.centroid[1],
      longitude: polygon.centroid[0],
    };
  }

  if (geometry.type === "MultiPolygon") {
    if (!Array.isArray(geometry.coordinates)) return null;

    let totalArea = 0;
    let weightedLon = 0;
    let weightedLat = 0;
    const fallbackCentroids: Position[] = [];

    for (const polygonRings of geometry.coordinates) {
      const polygon = polygonCentroid(polygonRings);
      if (!polygon) continue;
      totalArea += polygon.area;
      weightedLon += polygon.centroid[0] * polygon.area;
      weightedLat += polygon.centroid[1] * polygon.area;
      fallbackCentroids.push(polygon.centroid);
    }

    if (totalArea > 1e-12) {
      return {
        latitude: weightedLat / totalArea,
        longitude: weightedLon / totalArea,
      };
    }

    if (fallbackCentroids.length > 0) {
      const lon =
        fallbackCentroids.reduce((total, point) => total + point[0], 0) /
        fallbackCentroids.length;
      const lat =
        fallbackCentroids.reduce((total, point) => total + point[1], 0) /
        fallbackCentroids.length;
      return { latitude: lat, longitude: lon };
    }
  }

  return null;
}

function normalizeName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^kecamatan\s+/i, "")
    .replace(/\s+/g, " ");
}

export function buildRepresentativePointMap(
  geojson: GeoJsonCollectionLike | null | undefined,
  ranking: WilayahPotensiLike[],
): Map<string, GeoPoint> {
  const points = new Map<string, GeoPoint>();
  const features = geojson?.features ?? [];

  for (const feature of features) {
    const properties = feature.properties ?? {};
    const featureId =
      typeof properties.kecamatanId === "string"
        ? properties.kecamatanId
        : typeof properties.id === "string"
          ? properties.id
          : null;
    const rawName =
      properties.kecamatan ?? properties.NAME_3 ?? properties.nama ?? null;
    const featureName = typeof rawName === "string" ? normalizeName(rawName) : null;

    const matched = ranking.find(
      (item) =>
        (featureId && item.id === featureId) ||
        (featureName && normalizeName(item.nama) === featureName),
    );
    if (!matched) continue;

    const point = getRepresentativePoint(feature.geometry);
    if (point) points.set(matched.id, point);
  }

  return points;
}

export function getEligibleCandidateClasses(
  focusKelas: KelasPotensi,
): KelasPotensi[] {
  if (focusKelas === "rendah") return ["sedang", "tinggi"];
  return ["tinggi"];
}

export function getAlternativeReason(
  focusKelas: KelasPotensi,
  candidateKelas: KelasPotensi,
): string {
  if (focusKelas === "rendah" && candidateKelas === "sedang") {
    return "Kelas potensi sedang, lebih tinggi daripada kelas fokus (rendah).";
  }
  if (focusKelas === "rendah" && candidateKelas === "tinggi") {
    return "Kelas potensi tinggi, lebih tinggi daripada kelas fokus (rendah).";
  }
  if (focusKelas === "sedang" && candidateKelas === "tinggi") {
    return "Kelas potensi tinggi, lebih tinggi daripada kelas fokus (sedang).";
  }
  if (focusKelas === "tinggi" && candidateKelas === "tinggi") {
    return "Kelas potensi tinggi yang setara dengan fokus; ditampilkan sebagai pilihan setara, bukan klaim lebih unggul.";
  }
  return "Memenuhi kriteria kelas kandidat alternatif.";
}

export function findAreaAlternatives(input: {
  focus: WilayahPotensiLike;
  ranking: WilayahPotensiLike[];
  geojson: GeoJsonCollectionLike | null | undefined;
  limit?: number;
}): AlternatifWilayahItem[] {
  const { focus, ranking, geojson } = input;
  const limit =
    typeof input.limit === "number" && input.limit > 0
      ? Math.min(Math.floor(input.limit), MAX_ALTERNATIVES)
      : MAX_ALTERNATIVES;

  const points = buildRepresentativePointMap(geojson, ranking);
  const focusPoint = points.get(focus.id);
  if (!focusPoint) return [];

  const eligibleClasses = new Set(getEligibleCandidateClasses(focus.kelas));

  return ranking
    .filter(
      (item) =>
        item.id !== focus.id &&
        eligibleClasses.has(item.kelas) &&
        points.has(item.id),
    )
    .map((item) => {
      const point = points.get(item.id) as GeoPoint;
      return {
        wilayah: item,
        jarakKm: haversineDistanceKm(focusPoint, point),
        alasan: getAlternativeReason(focus.kelas, item.kelas),
      };
    })
    .sort(
      (a, b) =>
        a.jarakKm - b.jarakKm ||
        a.wilayah.nama.localeCompare(b.wilayah.nama, "id") ||
        a.wilayah.id.localeCompare(b.wilayah.id),
    )
    .slice(0, limit);
}

export function formatDistanceKm(distanceKm: number): string {
  return `${distanceKm.toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} km`;
}
