import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envLines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of envLines) {
    const [k, ...v] = line.split('=');
    if (k && v.length) process.env[k.trim()] = v.join('=').trim().replace(/^["']|["']$/g, '');
  }
}

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { KECAMATAN_DATA } from '../src/market-potential/kecamatan-dataset.js';

function createPrismaClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not defined in environment variables');
  }
  const parsedUrl = new URL(databaseUrl);
  parsedUrl.searchParams.delete('sslmode');

  const adapter = new PrismaPg({
    connectionString: parsedUrl.toString(),
    ssl: { rejectUnauthorized: false },
  });

  return new PrismaClient({ adapter });
}

const prisma = createPrismaClient();

async function seed() {
  console.log('Starting seed process for 15 kecamatan LokaGIS...');
  await prisma.$connect();

  // Load GeoJSON files
  const kecGeoPath = path.join(__dirname, '../../frontend/public/data/Kota Makassar-KECAMATAN.geojson');
  const kelGeoPath = path.join(__dirname, '../../frontend/public/data/Kota-Makassar-KEL_DESA.geojson');

  let kecGeoRaw = { features: [] as any[] };
  if (fs.existsSync(kecGeoPath)) {
    kecGeoRaw = JSON.parse(fs.readFileSync(kecGeoPath, 'utf8'));
  }

  let kelGeoRaw = { features: [] as any[] };
  if (fs.existsSync(kelGeoPath)) {
    kelGeoRaw = JSON.parse(fs.readFileSync(kelGeoPath, 'utf8'));
  }

  // Clear existing Wilayah, UmkmKuliner, Poi
  await prisma.poi.deleteMany({});
  await prisma.umkmKuliner.deleteMany({});
  await prisma.wilayah.deleteMany({});

  console.log('Database tables cleared.');

  for (const kecData of KECAMATAN_DATA) {
    const normKey = kecData.nama.trim().toLowerCase().replace(/\s+/g, '');

    // Find feature in Kota Makassar-KECAMATAN.geojson
    let targetFeature = kecGeoRaw.features.find((f: any) => {
      const pName = f.properties?.kecamatan || f.properties?.NAME_3 || f.properties?.nama || '';
      return pName.trim().toLowerCase().replace(/^kecamatan\s+/, '').replace(/\s+/g, '') === normKey;
    });

    let featureCollection;

    if (targetFeature) {
      featureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              ...targetFeature.properties,
              kecamatan: kecData.nama,
              NAME_3: kecData.nama,
            },
            geometry: targetFeature.geometry,
          },
        ],
      };
    } else {
      // Fallback for Kepulauan Sangkarrang using KEL_DESA if needed
      const subFeatures = kelGeoRaw.features.filter((f: any) => {
        const kName = f.properties?.kecamatan || f.properties?.KECAMATAN;
        return kName && kName.trim().toLowerCase().replace(/\s+/g, '') === normKey;
      });

      const allRings: any[] = [];
      for (const f of subFeatures) {
        if (f.geometry?.type === 'Polygon') {
          allRings.push(f.geometry.coordinates);
        } else if (f.geometry?.type === 'MultiPolygon') {
          allRings.push(...f.geometry.coordinates);
        }
      }

      featureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              kecamatan: kecData.nama,
              NAME_3: kecData.nama,
            },
            geometry: {
              type: 'MultiPolygon',
              coordinates: allRings,
            },
          },
        ],
      };
    }

    const createdKec = await prisma.wilayah.create({
      data: {
        nama: kecData.nama,
        tipe: 'kecamatan',
        jumlahPenduduk: kecData.jumlahPenduduk,
        luasWilayahKm2: kecData.luasWilayahKm2,
        aksesibilitas: kecData.aksesibilitas,
        geometri: JSON.stringify(featureCollection),
      },
    });

    console.log(`Seeded Wilayah [${createdKec.nama}] (ID: ${createdKec.id}) - Clean Kecamatan Boundary Polygon`);

    // Seed dummy POI and UMKM records to match count for DB queries
    const umkmRecords = Array.from({ length: kecData.umkmCount }).map((_, i) => ({
      namaUmkm: `UMKM Kuliner ${kecData.nama} #${i + 1}`,
      alamat: `Jl. Utama ${kecData.nama} No. ${i + 1}`,
      kecamatanId: createdKec.id,
    }));
    await prisma.umkmKuliner.createMany({ data: umkmRecords });

    const poiRecords = Array.from({ length: kecData.poiCount }).map((_, i) => ({
      nama: `POI ${kecData.nama} #${i + 1}`,
      kategori: i % 4 === 0 ? 'sekolah' : i % 4 === 1 ? 'pasar' : i % 4 === 2 ? 'kantor' : 'ibadah',
      kecamatanId: createdKec.id,
    }));
    await prisma.poi.createMany({ data: poiRecords });
  }

  console.log(`Seed finished successfully! Seeded ${KECAMATAN_DATA.length} kecamatan.`);
}

seed()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
