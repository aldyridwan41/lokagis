import {
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import {
  findLocalKecamatan,
  getLocalKecamatanData,
} from "./local-wilayah-data.js";

export interface DataIndikator {
  id: string;
  nama: string;
  kepadatanPenduduk: number;
  jumlahUmkmKuliner: number;
  poi: number;
  aksesibilitas: number;
  geojsonWilayah: any;
}

interface WilayahRow {
  id: string;
  nama: string;
  tipe: string;
  parentId: string | null;
  jumlahPenduduk: number | null;
  luasWilayahKm2: number | null;
  aksesibilitas: number | null;
  geometri: string | null;
}

@Injectable()
export class WilayahDataService {
  private readonly logger = new Logger(WilayahDataService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Ambil data indikator 1 kecamatan berdasarkan ID atau Nama */
  async ambilDataIndikator(kecamatanIdOrName: string): Promise<DataIndikator> {
    try {
      return await this.ambilDataIndikatorDariDatabase(kecamatanIdOrName);
    } catch (error) {
      if (!this.bisaPakaiDataLokal(error)) throw error;

      const lokal = findLocalKecamatan(kecamatanIdOrName);
      if (!lokal) {
        throw new NotFoundException(
          `Data wilayah '${kecamatanIdOrName}' tidak ditemukan`,
        );
      }

      this.logger.warn(
        "Database wilayah tidak tersedia. Menggunakan dataset lokal 15 kecamatan (development fallback).",
      );
      return lokal;
    }
  }

  private async ambilDataIndikatorDariDatabase(
    kecamatanIdOrName: string,
  ): Promise<DataIndikator> {
    const wilayah = (await this.prisma.wilayah.findFirst({
      where: {
        tipe: "kecamatan",
        OR: [
          { id: kecamatanIdOrName },
          { nama: { equals: kecamatanIdOrName, mode: "insensitive" } },
        ],
      },
    })) as WilayahRow | null;

    if (!wilayah) {
      this.logger.warn(`Kecamatan tidak ditemukan: ${kecamatanIdOrName}`);
      throw new NotFoundException(`Data wilayah '${kecamatanIdOrName}' tidak ditemukan`);
    }

    const kepadatanPenduduk = this.hitungKepadatan(wilayah);
    const jumlahUmkmKuliner = await this.prisma.umkmKuliner.count({
      where: { kecamatanId: wilayah.id },
    });
    const poi = await this.prisma.poi.count({
      where: { kecamatanId: wilayah.id },
    });
    const aksesibilitas = wilayah.aksesibilitas ?? 70;
    const geojsonWilayah = this.parseGeoJSON(wilayah.geometri);

    return {
      id: wilayah.id,
      nama: wilayah.nama,
      kepadatanPenduduk,
      jumlahUmkmKuliner,
      poi,
      aksesibilitas,
      geojsonWilayah,
    };
  }

  /** Ambil seluruh 15 kecamatan beserta 4 indikator dan GeoJSON */
  async ambilSemuaKecamatanData(): Promise<DataIndikator[]> {
    try {
      return await this.ambilSemuaKecamatanDataDariDatabase();
    } catch (error) {
      if (!this.bisaPakaiDataLokal(error)) throw error;

      this.logger.warn(
        "Database wilayah tidak tersedia. Menggunakan dataset lokal 15 kecamatan (development fallback).",
      );
      return getLocalKecamatanData();
    }
  }

  private async ambilSemuaKecamatanDataDariDatabase(): Promise<DataIndikator[]> {
    const listWilayah = (await this.prisma.wilayah.findMany({
      where: { tipe: "kecamatan" },
      orderBy: { nama: "asc" },
    })) as WilayahRow[];

    const result: DataIndikator[] = [];

    for (const w of listWilayah) {
      const kepadatanPenduduk = this.hitungKepadatan(w);
      const jumlahUmkmKuliner = await this.prisma.umkmKuliner.count({
        where: { kecamatanId: w.id },
      });
      const poi = await this.prisma.poi.count({
        where: { kecamatanId: w.id },
      });
      const aksesibilitas = w.aksesibilitas ?? 70;
      const geojsonWilayah = this.parseGeoJSON(w.geometri);

      result.push({
        id: w.id,
        nama: w.nama,
        kepadatanPenduduk,
        jumlahUmkmKuliner,
        poi,
        aksesibilitas,
        geojsonWilayah,
      });
    }

    return result;
  }

  private hitungKepadatan(wilayah: WilayahRow): number {
    const { jumlahPenduduk, luasWilayahKm2 } = wilayah;
    if (!jumlahPenduduk || !luasWilayahKm2 || luasWilayahKm2 === 0) {
      return 0;
    }
    return Math.round(jumlahPenduduk / luasWilayahKm2);
  }

  private parseGeoJSON(raw: string | null): any {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      this.logger.warn("Gagal parse GeoJSON dari database");
      return null;
    }
  }

  async daftarKecamatan() {
    try {
      return await this.prisma.wilayah.findMany({
        where: { tipe: "kecamatan" },
        select: { id: true, nama: true },
        orderBy: { nama: "asc" },
      });
    } catch (error) {
      if (!this.bisaPakaiDataLokal(error)) throw error;

      this.logger.warn(
        "Database wilayah tidak tersedia. Menggunakan dataset lokal 15 kecamatan (development fallback).",
      );
      return getLocalKecamatanData().map((kecamatan) => ({
        id: kecamatan.id,
        nama: kecamatan.nama,
      }));
    }
  }

  private bisaPakaiDataLokal(error: unknown): boolean {
    if (process.env.NODE_ENV === "production") return false;

    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
    if (/^P10\d{2}$/.test(code)) return true;

    const message = error instanceof Error ? error.message : String(error);
    return /(tenant\/user|ENOTFOUND|ECONNREFUSED|EACCES|database|connect|timeout|closed|terminated)/i.test(
      message,
    );
  }
}
