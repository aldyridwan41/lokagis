import type { UMKMData, UMKMFlatItem } from "@/lib/types/umkm";

export interface UMKMProcessed {
  items: UMKMFlatItem[];
  /** Map of kelurahan name -> UMKM count */
  countByKelurahan: Map<string, number>;
  /** Total items */
  total: number;
}

export async function loadUMKMData(): Promise<UMKMProcessed> {
  const res = await fetch("/data/umkm_kuliner.json");
  if (!res.ok) throw new Error("Gagal memuat data UMKM");
  const raw: UMKMData = await res.json();

  const items: UMKMFlatItem[] = [];
  const countByKelurahan = new Map<string, number>();

  for (const [kelurahan, entries] of Object.entries(raw.data_per_kelurahan)) {
    for (const entry of entries) {
      items.push({ ...entry, kelurahan });
    }
    countByKelurahan.set(kelurahan, entries.length);
  }

  return { items, countByKelurahan, total: raw.total_umkm };
}
