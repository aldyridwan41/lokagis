import { Injectable } from "@nestjs/common";
import type { DataIndikator } from "./wilayah-data.service.js";

export type KelasPotensi = "rendah" | "sedang" | "tinggi";

export interface KecamatanRankItem {
  rank: number;
  id: string;
  nama: string;
  skor: number;
  kelas: KelasPotensi;
  ringkasanData: {
    kepadatanPenduduk: number;
    jumlahUmkmKompetitor: number;
    poi: number;
    aksesibilitas: number;
  };
}

export interface HasilOverlay {
  skor: number;
  kelas: KelasPotensi;
  geojsonKlasifikasi: any;
}

export interface OverviewResult {
  ranking: KecamatanRankItem[];
  geojson: any;
}

@Injectable()
export class AhpWeightedOverlayService {
  // ── Bobot AHP 4 Indikator ─────────────────────────────────────
  private readonly BOBOT = {
    kepadatanPenduduk: 0.35,
    poi: 0.25,
    jumlahUmkmKuliner: 0.20,
    aksesibilitas: 0.20,
  } as const;

  // ── Ambang Klasifikasi 3 Kelas (Equal Interval 0 - 100) ──────────────
  private readonly AMBANG = {
    tinggi: 66.67,
    sedang: 33.33,
  } as const;

  /** Jalankan analisis individual untuk 1 kecamatan */
  jalankanAnalisis(data: DataIndikator): HasilOverlay {
    const normal = {
      kepadatanPenduduk: Math.min((data.kepadatanPenduduk / 35000) * 100, 100),
      poi: Math.min((data.poi / 130) * 100, 100),
      jumlahUmkmKuliner: Math.min((data.jumlahUmkmKuliner / 1250) * 100, 100),
      aksesibilitas: Math.min((data.aksesibilitas / 100) * 100, 100),
    };

    const skor = Math.round(
      normal.kepadatanPenduduk * this.BOBOT.kepadatanPenduduk +
      normal.poi * this.BOBOT.poi +
      normal.jumlahUmkmKuliner * this.BOBOT.jumlahUmkmKuliner +
      normal.aksesibilitas * this.BOBOT.aksesibilitas
    );

    const kelas = this.klasifikasikan(skor);
    const geojsonKlasifikasi = this.sematkanKelas(data.geojsonWilayah, kelas, skor, data);

    return { skor, kelas, geojsonKlasifikasi };
  }

  /** Hitung overview 15 kecamatan secara dinamis & terurut 1-15 */
  hitungSemuaOverview(semuaKecamatan: DataIndikator[]): OverviewResult {
    if (semuaKecamatan.length === 0) {
      return { ranking: [], geojson: { type: "FeatureCollection", features: [] } };
    }

    // Min-Max relatif dari database
    const maxKep = Math.max(...semuaKecamatan.map((k) => k.kepadatanPenduduk), 1);
    const maxPoi = Math.max(...semuaKecamatan.map((k) => k.poi), 1);
    const maxUmkm = Math.max(...semuaKecamatan.map((k) => k.jumlahUmkmKuliner), 1);
    const maxAks = Math.max(...semuaKecamatan.map((k) => k.aksesibilitas), 1);

    const calculated = semuaKecamatan.map((kec) => {
      const normKep = (kec.kepadatanPenduduk / maxKep) * 100;
      const normPoi = (kec.poi / maxPoi) * 100;
      const normUmkm = (kec.jumlahUmkmKuliner / maxUmkm) * 100;
      const normAks = (kec.aksesibilitas / maxAks) * 100;

      const rawSkor =
        normKep * this.BOBOT.kepadatanPenduduk +
        normPoi * this.BOBOT.poi +
        normUmkm * this.BOBOT.jumlahUmkmKuliner +
        normAks * this.BOBOT.aksesibilitas;

      const skor = Math.round(rawSkor);
      const kelas = this.klasifikasikan(skor);

      return {
        data: kec,
        skor,
        kelas,
      };
    });

    // Urutkan dari skor tertinggi (Rank 1 hingga N)
    calculated.sort((a, b) => b.skor - a.skor);

    const ranking: KecamatanRankItem[] = calculated.map((item, idx) => ({
      rank: idx + 1,
      id: item.data.id,
      nama: item.data.nama,
      skor: item.skor,
      kelas: item.kelas,
      ringkasanData: {
        kepadatanPenduduk: item.data.kepadatanPenduduk,
        jumlahUmkmKompetitor: item.data.jumlahUmkmKuliner,
        poi: item.data.poi,
        aksesibilitas: item.data.aksesibilitas,
      },
    }));

    // Gabungkan seluruh fitur GeoJSON dengan property lengkap (rank, skor, kelas, 4 indikator)
    const allFeatures: any[] = [];
    for (const item of calculated) {
      const rankInfo = ranking.find((r) => r.id === item.data.id);
      const geo = item.data.geojsonWilayah;

      if (geo?.features && Array.isArray(geo.features)) {
        for (const f of geo.features) {
          allFeatures.push({
            ...f,
            properties: {
              ...f.properties,
              NAME_3: item.data.nama,
              kecamatan: item.data.nama,
              kecamatanId: item.data.id,
              rank: rankInfo?.rank ?? 0,
              score: item.skor,
              potentialClass: item.kelas,
              kepadatan: item.data.kepadatanPenduduk,
              umkmTotal: item.data.jumlahUmkmKuliner,
              poiCount: item.data.poi,
              aksesibilitas: item.data.aksesibilitas,
            },
          });
        }
      }
    }

    return {
      ranking,
      geojson: {
        type: "FeatureCollection",
        features: allFeatures,
      },
    };
  }

  private klasifikasikan(skor: number): KelasPotensi {
    if (skor >= this.AMBANG.tinggi) return "tinggi";
    if (skor >= this.AMBANG.sedang) return "sedang";
    return "rendah";
  }

  private sematkanKelas(geojson: any, kelas: KelasPotensi, skor: number, data: DataIndikator): any {
    if (!geojson?.features) return geojson;
    return {
      ...geojson,
      features: geojson.features.map((f: any) => ({
        ...f,
        properties: {
          ...f.properties,
          NAME_3: data.nama,
          kecamatan: data.nama,
          potentialClass: kelas,
          score: skor,
          kepadatan: data.kepadatanPenduduk,
          umkmTotal: data.jumlahUmkmKuliner,
          poiCount: data.poi,
          aksesibilitas: data.aksesibilitas,
        },
      })),
    };
  }
}
