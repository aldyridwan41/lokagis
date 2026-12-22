export type KecamatanOption = {
  readonly id: string;
  readonly nama: string;
};

export const KECAMATAN_OPTIONS: readonly KecamatanOption[] = [
  { id: 'biringkanaya', nama: 'Biringkanaya' },
  { id: 'bontoala', nama: 'Bontoala' },
  { id: 'kepulauan-sangkarrang', nama: 'Kepulauan Sangkarrang' },
  { id: 'makassar', nama: 'Makassar' },
  { id: 'mamajang', nama: 'Mamajang' },
  { id: 'manggala', nama: 'Manggala' },
  { id: 'mariso', nama: 'Mariso' },
  { id: 'panakkukang', nama: 'Panakkukang' },
  { id: 'rappocini', nama: 'Rappocini' },
  { id: 'tallo', nama: 'Tallo' },
  { id: 'tamalanrea', nama: 'Tamalanrea' },
  { id: 'tamalate', nama: 'Tamalate' },
  { id: 'ujung-pandang', nama: 'Ujung Pandang' },
  { id: 'ujung-tanah', nama: 'Ujung Tanah' },
  { id: 'wajo', nama: 'Wajo' },
];

export const KECAMATAN_IDS: readonly string[] = KECAMATAN_OPTIONS.map(
  (item) => item.id,
);

const KECAMATAN_BY_ID = new Map(
  KECAMATAN_OPTIONS.map((item) => [item.id, item] as const),
);

function normalizeName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^kecamatan\s+/i, '')
    .replace(/\s+/g, ' ');
}

const KECAMATAN_BY_NAME = new Map(
  KECAMATAN_OPTIONS.map((item) => [normalizeName(item.nama), item] as const),
);

export function findKecamatanById(
  id: string | null | undefined,
): KecamatanOption | null {
  if (typeof id !== 'string') return null;
  const normalized = id.trim();
  if (!normalized) return null;
  return KECAMATAN_BY_ID.get(normalized) ?? null;
}

export function findKecamatanByName(
  name: string | null | undefined,
): KecamatanOption | null {
  if (typeof name !== 'string') return null;
  const normalized = normalizeName(name);
  if (!normalized) return null;
  return KECAMATAN_BY_NAME.get(normalized) ?? null;
}
