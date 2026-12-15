export interface UMKMItem {
  no: number;
  nama_pemilik: string;
  nik: string;
  jenis_umkm: string;
  no_hp: string;
  nama_umkm: string;
  alamat: string;
  latitude: number;
  longitude: number;
  geo_precision: string;
  kelurahan: string;
}

export interface UMKMData {
  kategori: string;
  kecamatan: string;
  kota: string;
  total_umkm: number;
  total_kelurahan: number;
  data_per_kelurahan: Record<string, Omit<UMKMItem, "kelurahan">[]>;
}

/** Flat UMKM item with kelurahan name attached */
export type UMKMFlatItem = UMKMItem;

export interface UMKMSubCategory {
  id: string;
  label: string;
  ready: boolean;
  dataKey: string;
}

export interface UMKMLayerGroup {
  id: string;
  label: string;
  children: UMKMSubCategory[];
}
