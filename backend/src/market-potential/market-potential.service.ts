import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { AhpWeightedOverlayService } from "./ahp-weighted-overlay.service.js";
import { WilayahDataService } from "./wilayah-data.service.js";
import { AnthropicAIService } from "./anthropic-ai.service.js";
import type { JelaskanAIDto } from "./dto/analisis.dto.js";

@Injectable()
export class MarketPotentialService {
  constructor(
    private readonly ahpWeightedOverlay: AhpWeightedOverlayService,
    private readonly wilayahData: WilayahDataService,
    private readonly anthropicAI: AnthropicAIService,
  ) {}

  /** Ambil gambaran umum 15 kecamatan (peta + ranking terurut 1-15 + 4 indikator) */
  async getOverview() {
    const semuaData = await this.wilayahData.ambilSemuaKecamatanData();
    return this.ahpWeightedOverlay.hitungSemuaOverview(semuaData);
  }

  /** Analisis spesifik 1 kecamatan */
  async analisisPotensiPasar(kecamatanIdOrName: string) {
    const dataWilayah = await this.wilayahData.ambilDataIndikator(kecamatanIdOrName);
    if (!dataWilayah) {
      throw new InternalServerErrorException("Data wilayah tidak tersedia");
    }

    const overview = await this.getOverview();
    const rankInfo = overview.ranking.find((r) => r.id === dataWilayah.id || r.nama.toLowerCase() === dataWilayah.nama.toLowerCase());

    const hasilOverlay = this.ahpWeightedOverlay.jalankanAnalisis(dataWilayah);
    const rankNum = rankInfo?.rank ?? 1;
    const insight = this.susunInsight(hasilOverlay.kelas, dataWilayah, rankNum);

    return {
      result: {
        potentialClass: hasilOverlay.kelas,
        score: hasilOverlay.skor,
        rank: rankNum,
        insight,
        classifiedArea: hasilOverlay.geojsonKlasifikasi,
      },
      ringkasanData: {
        kepadatanPenduduk: dataWilayah.kepadatanPenduduk,
        jumlahUmkmKompetitor: dataWilayah.jumlahUmkmKuliner,
        poi: dataWilayah.poi,
        aksesibilitas: dataWilayah.aksesibilitas,
      },
    };
  }

  private susunInsight(
    kelas: string,
    data: { kepadatanPenduduk: number; jumlahUmkmKuliner: number; poi: number; aksesibilitas: number },
    rank: number,
  ): string {
    const label: Record<string, string> = {
      tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah",
    };

    const bagian = [
      `Kecamatan ini menempati Peringkat #${rank} dari 15 kecamatan di Kota Makassar dengan potensi pasar ${label[kelas] ?? kelas} untuk usaha kuliner.`,
    ];
    if (data.kepadatanPenduduk > 0)
      bagian.push(`Kepadatan penduduk tercatat ${data.kepadatanPenduduk.toLocaleString("id-ID")} jiwa/km².`);
    if (data.jumlahUmkmKuliner > 0)
      bagian.push(`Terdapat ${data.jumlahUmkmKuliner} UMKM kuliner sejenis.`);
    if (data.poi > 0)
      bagian.push(`Ditemukan ${data.poi} titik pusat keramaian (POI).`);
    if (data.aksesibilitas > 0)
      bagian.push(`Skor indeks aksesibilitas wilayah adalah ${data.aksesibilitas}/100.`);

    return bagian.join(" ");
  }

  /** AI explain — berbasis data Web GIS database 15 kecamatan */
  async jelaskanDenganAI(dto: JelaskanAIDto) {
    const prompt = [
      "Anda adalah AI Agent analisis potensi pasar LokaGIS untuk UMKM Kuliner di Kota Makassar.",
      "Tugas Anda: Memberikan penjelasan bisnis yang taktis, ramah, dan berbasis data ilmiah Web GIS.",
      "Jawablah pertanyaan pengguna hanya berdasarkan data kependudukan, keramaian, persaingan UMKM, dan aksesibilitas berikut.",
      "",
      `Data Wilayah Terpilih:`,
      `- Kecamatan: ${dto.kecamatan}`,
      `- Peringkat Potensi: Rank #${dto.result?.rank ?? "1"} dari 15 kecamatan`,
      `- Kelas Potensi Pasar: ${dto.result?.potentialClass ?? "sedang"}`,
      `- Skor Potensi: ${dto.result?.score ?? 50}/100`,
      `- Kepadatan Penduduk: ${dto.ringkasanData?.kepadatanPenduduk ?? 0} jiwa/km²`,
      `- UMKM Kuliner Sejenis: ${dto.ringkasanData?.jumlahUmkmKompetitor ?? 0} lokasi`,
      `- POI Keramaian: ${dto.ringkasanData?.poi ?? 0} titik`,
      `- Aksesibilitas: ${dto.ringkasanData?.aksesibilitas ?? 70}/100`,
      `- Insight Sistem: ${dto.result?.insight ?? ""}`,
      "",
      dto.pertanyaan ? `Pertanyaan Pengguna: "${dto.pertanyaan}"` : "Mohon berikan ringkasan potensi pasar serta rekomendasi strategi bisnis untuk lokasi ini.",
    ].join("\n");

    const penjelasan = await this.anthropicAI.jelaskan(prompt);
    return { penjelasan };
  }
}
