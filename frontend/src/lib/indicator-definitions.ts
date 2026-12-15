import type { IndicatorDefinition } from "@/lib/types/analisis-pasar";

/**
 * Indikator tetap untuk penelitian Analisis Potensi Pasar UMKM Kuliner.
 * Key teknis (`jumlah_umkm_kompetitor`) tetap dipakai internal,
 * tapi label yang ditampilkan ke user selalu bahasa bisnis.
 */
export const INDIKATOR_TETAP: IndicatorDefinition[] = [
  {
    key: "kepadatan_penduduk",
    label: "Kepadatan Penduduk",
    description: "Jumlah penduduk per kilometer persegi di setiap kecamatan (jiwa/km²).",
  },
  {
    key: "poi",
    label: "Kepadatan POI",
    description: "Jumlah titik fasilitas publik dan pusat keramaian per kilometer persegi (titik/km²).",
  },
  {
    key: "jumlah_umkm_kompetitor",
    label: "Kepadatan Usaha Kuliner Sejenis",
    description: "Jumlah lokasi pesaing usaha kuliner sejenis per kilometer persegi (titik/km²).",
  },
  {
    key: "aksesibilitas",
    label: "Aksesibilitas Wilayah",
    description: "Panjang jaringan jalan utama per kilometer persegi kecamatan (km jalan/km²).",
  },
] as const;
