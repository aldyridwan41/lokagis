/**
 * Domain types untuk fitur **Analisis Potensi Pasar** LokaGIS.
 * Single source of truth antara Frontend, Backend, dan AI Agent.
 */

import type { GeoJsonCollectionLike } from "@/lib/alternatif-wilayah";

export type IndicatorKey =
  | "kepadatan_penduduk"
  | "jumlah_umkm_kompetitor"
  | "poi"
  | "aksesibilitas";

export interface IndicatorDefinition {
  key: IndicatorKey;
  label: string;
  description: string;
}

export interface Kecamatan {
  id: string;
  nama: string;
}

export type MarketPotentialClass = "rendah" | "sedang" | "tinggi";

export interface WeightedOverlayResult {
  potentialClass: MarketPotentialClass;
  score: number;
  rank?: number;
  insight: string;
  classifiedArea?: unknown;
}

export interface RingkasanDataWilayah {
  kepadatanPenduduk: number;
  jumlahUmkmKompetitor: number;
  poi: number;
  aksesibilitas: number;
}

export interface KecamatanRankItem {
  rank: number;
  id: string;
  nama: string;
  skor: number;
  kelas: MarketPotentialClass;
  ringkasanData: RingkasanDataWilayah;
}

export type DataValidationStatus = "validated" | "pending" | "unvalidated";

export interface OverviewResponsePayload {
  ranking: KecamatanRankItem[];
  geojson: GeoJsonCollectionLike | null;
  validationStatus?: DataValidationStatus | string;
}

export interface AnalysisRequestPayload {
  kecamatanId?: string;
  kecamatan?: string;
  indicators?: IndicatorKey[];
}

export interface AnalysisResponsePayload {
  result: WeightedOverlayResult;
  ringkasanData: RingkasanDataWilayah;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: string };

export interface AnalysisContextForAI {
  kecamatan: Kecamatan | null;
  indicators: IndicatorKey[];
  ringkasanData: RingkasanDataWilayah | null;
  result: WeightedOverlayResult | null;
  pertanyaan?: string;
}
