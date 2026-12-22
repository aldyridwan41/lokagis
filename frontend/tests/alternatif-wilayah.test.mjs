import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

import {
  areaFixtureGeoJson,
  areaFixtureMultiPolygon,
  areaFixtureRanking,
} from "./fixtures/alternatif-wilayah.fixture.mjs";

const modulePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/lib/alternatif-wilayah.ts",
);
const {
  buildRepresentativePointMap,
  findAreaAlternatives,
  formatDistanceKm,
  getRepresentativePoint,
  haversineDistanceKm,
} = await import(pathToFileURL(modulePath).href);

const byId = (id) => areaFixtureRanking.find((item) => item.id === id);
const focusFixtureIds = new Set([
  "fokus-rendah",
  "fokus-sedang",
  "fokus-tinggi",
]);
const rankingFor = (focusId) =>
  areaFixtureRanking.filter(
    (item) => !focusFixtureIds.has(item.id) || item.id === focusId,
  );

test("Haversine menghitung jarak garis lurus yang wajar", () => {
  const a = { latitude: -5.11, longitude: 119.41 };
  const b = { latitude: -5.11, longitude: 119.42 };
  const distance = haversineDistanceKm(a, b);

  assert.ok(distance > 1.1 && distance < 1.12, `jarak tak terduga: ${distance}`);
  assert.equal(haversineDistanceKm(a, a), 0);
  assert.ok(formatDistanceKm(distance).endsWith("km"));
});

test("Titik representatif diambil dari centroid geometri GeoJSON", () => {
  const point = getRepresentativePoint({
    type: "Polygon",
    coordinates: [
      [
        [119.40, -5.10],
        [119.42, -5.10],
        [119.42, -5.12],
        [119.40, -5.12],
        [119.40, -5.10],
      ],
    ],
  });

  assert.ok(point);
  assert.ok(Math.abs(point.longitude - 119.41) < 1e-9);
  assert.ok(Math.abs(point.latitude - -5.11) < 1e-9);

  const multiPoint = getRepresentativePoint({
    type: "MultiPolygon",
    coordinates: areaFixtureMultiPolygon.coordinates,
  });
  assert.ok(multiPoint);
  assert.ok(Math.abs(multiPoint.longitude - 119.41) < 1e-9);
  assert.ok(Math.abs(multiPoint.latitude - -5.10) < 1e-9);
});

test("Peta titik representatif menghubungkan fitur dengan ranking lewat id/nama", () => {
  const points = buildRepresentativePointMap(areaFixtureGeoJson, areaFixtureRanking);
  assert.ok(points.has("tie-alpha"));
  assert.ok(points.has("tie-beta"));
  assert.ok(points.has("fokus-rendah"));
  assert.equal(points.has("tanpa-geometri"), false);
});

test("Fokus kelas rendah memilih kandidat sedang/tinggi, bukan rendah atau diri sendiri", () => {
  const result = findAreaAlternatives({
    focus: byId("fokus-rendah"),
    ranking: rankingFor("fokus-rendah"),
    geojson: areaFixtureGeoJson,
  });

  assert.equal(result.length, 3);
  assert.ok(result.every((item) => item.wilayah.id !== "fokus-rendah"));
  assert.ok(result.every((item) => item.wilayah.kelas !== "rendah"));
  assert.deepEqual(
    result.map((item) => item.wilayah.id),
    ["tie-alpha", "tie-beta", "sedang-dekat"],
  );
  assert.ok(result[0].jarakKm <= result[1].jarakKm);
  assert.ok(result[1].jarakKm <= result[2].jarakKm);
  assert.match(result[0].alasan, /lebih tinggi/i);
});

test("Fokus kelas sedang hanya memilih kandidat kelas tinggi", () => {
  const result = findAreaAlternatives({
    focus: byId("fokus-sedang"),
    ranking: rankingFor("fokus-sedang"),
    geojson: areaFixtureGeoJson,
  });

  assert.equal(result.length, 3);
  assert.ok(result.every((item) => item.wilayah.kelas === "tinggi"));
  assert.ok(result.every((item) => item.wilayah.id !== "fokus-sedang"));
  assert.deepEqual(
    result.map((item) => item.wilayah.id),
    ["tie-alpha", "tinggi-mid", "tinggi-jauh"],
  );
  assert.match(result[0].alasan, /lebih tinggi/i);
});

test("Fokus kelas tinggi memilih kelas tinggi lain yang setara dan tidak merekomendasikan diri sendiri", () => {
  const result = findAreaAlternatives({
    focus: byId("fokus-tinggi"),
    ranking: rankingFor("fokus-tinggi"),
    geojson: areaFixtureGeoJson,
  });

  assert.equal(result.length, 3);
  assert.ok(result.every((item) => item.wilayah.kelas === "tinggi"));
  assert.ok(result.every((item) => item.wilayah.id !== "fokus-tinggi"));
  assert.deepEqual(
    result.map((item) => item.wilayah.id),
    ["tie-alpha", "tinggi-mid", "tinggi-jauh"],
  );
  assert.match(result[0].alasan, /setara/i);
});

test("Urutan deterministik saat jarak sama dan maksimal tiga kandidat", () => {
  const result = findAreaAlternatives({
    focus: byId("fokus-rendah"),
    ranking: rankingFor("fokus-rendah"),
    geojson: areaFixtureGeoJson,
    limit: 10,
  });

  assert.equal(result.length, 3);
  assert.deepEqual(
    result.slice(0, 2).map((item) => item.wilayah.nama),
    ["Alpha", "Beta"],
  );
  assert.equal(result[0].jarakKm, result[1].jarakKm);
  assert.ok(
    result[0].wilayah.nama.localeCompare(result[1].wilayah.nama, "id") <= 0,
  );
});

test("Kandidat kurang dari tiga ditampilkan apa adanya", () => {
  const subset = areaFixtureRanking.filter((item) =>
    ["fokus-rendah", "tie-alpha", "rendah-dekat"].includes(item.id),
  );
  const result = findAreaAlternatives({
    focus: byId("fokus-rendah"),
    ranking: subset,
    geojson: areaFixtureGeoJson,
  });

  assert.equal(result.length, 1);
  assert.equal(result[0].wilayah.id, "tie-alpha");
});

test("Kandidat tanpa titik representatif valid dilewati", () => {
  const result = findAreaAlternatives({
    focus: byId("fokus-sedang"),
    ranking: [
      byId("fokus-sedang"),
      byId("tanpa-geometri"),
      byId("tie-alpha"),
    ],
    geojson: areaFixtureGeoJson,
  });

  assert.deepEqual(
    result.map((item) => item.wilayah.id),
    ["tie-alpha"],
  );
});

test("Fokus tanpa geometri valid tidak menghasilkan alternatif", () => {
  const result = findAreaAlternatives({
    focus: byId("tanpa-geometri"),
    ranking: areaFixtureRanking,
    geojson: areaFixtureGeoJson,
  });

  assert.deepEqual(result, []);
});
