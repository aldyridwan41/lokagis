// Fixture pengujian terisolasi — bukan data aplikasi utama dan aman dihapus.
// Koordinat di sini hanya untuk menguji algoritma Alternatif Wilayah.

export const areaFixtureRanking = [
  { id: "fokus-rendah", nama: "Fokus Rendah", kelas: "rendah", skor: 20, rank: 15 },
  { id: "fokus-sedang", nama: "Fokus Sedang", kelas: "sedang", skor: 50, rank: 8 },
  { id: "fokus-tinggi", nama: "Fokus Tinggi", kelas: "tinggi", skor: 85, rank: 1 },
  { id: "tie-alpha", nama: "Alpha", kelas: "tinggi", skor: 80, rank: 2 },
  { id: "tie-beta", nama: "Beta", kelas: "sedang", skor: 45, rank: 10 },
  { id: "sedang-dekat", nama: "Sedang Dekat", kelas: "sedang", skor: 44, rank: 11 },
  { id: "rendah-dekat", nama: "Rendah Dekat", kelas: "rendah", skor: 18, rank: 16 },
  { id: "tinggi-mid", nama: "Tinggi Tengah", kelas: "tinggi", skor: 75, rank: 4 },
  { id: "tinggi-jauh", nama: "Tinggi Jauh", kelas: "tinggi", skor: 68, rank: 5 },
  { id: "tanpa-geometri", nama: "Tanpa Geometri", kelas: "tinggi", skor: 70, rank: 6 },
];

function rectangle(lonCenter, latCenter, half = 0.002) {
  return [
    [
      [lonCenter - half, latCenter - half],
      [lonCenter + half, latCenter - half],
      [lonCenter + half, latCenter + half],
      [lonCenter - half, latCenter + half],
      [lonCenter - half, latCenter - half],
    ],
  ];
}

function polygonFeature(id, nama, lonCenter, latCenter, geometryType = "Polygon") {
  return {
    type: "Feature",
    properties: {
      kecamatanId: id,
      kecamatan: nama,
    },
    geometry:
      geometryType === "MultiPolygon"
        ? {
            type: "MultiPolygon",
            coordinates: [rectangle(lonCenter, latCenter)],
          }
        : {
            type: "Polygon",
            coordinates: rectangle(lonCenter, latCenter),
          },
  };
}

export const areaFixtureGeoJson = {
  type: "FeatureCollection",
  features: [
    polygonFeature("fokus-rendah", "Fokus Rendah", 119.41, -5.11),
    polygonFeature("fokus-sedang", "Fokus Sedang", 119.41, -5.11),
    polygonFeature("fokus-tinggi", "Fokus Tinggi", 119.41, -5.11),
    polygonFeature("tie-alpha", "Alpha", 119.42, -5.11, "MultiPolygon"),
    polygonFeature("tie-beta", "Beta", 119.42, -5.11),
    polygonFeature("sedang-dekat", "Sedang Dekat", 119.41, -5.12),
    polygonFeature("rendah-dekat", "Rendah Dekat", 119.411, -5.11),
    polygonFeature("tinggi-mid", "Tinggi Tengah", 119.44, -5.11),
    polygonFeature("tinggi-jauh", "Tinggi Jauh", 119.50, -5.11),
  ],
};

export const areaFixtureMultiPolygon = {
  type: "MultiPolygon",
  coordinates: [
    rectangle(119.40, -5.10, 0.001),
    rectangle(119.42, -5.10, 0.001),
  ],
};
