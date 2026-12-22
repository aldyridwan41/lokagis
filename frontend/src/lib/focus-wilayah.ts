import type { BusinessProfile } from "@/lib/api/auth";
import type { KecamatanOption } from "@/lib/api/market-potential";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";

export type ProfileFocusSource =
  | "profile-interest"
  | "profile-business"
  | "profile-domicile";

export type FocusSource = ProfileFocusSource | "manual";

export type ProfileFocus = {
  item: KecamatanRankItem;
  source: ProfileFocusSource;
  label: string;
};

export type ActiveFocus = {
  item: KecamatanRankItem;
  source: FocusSource;
  label: string;
};

export type FocusSelection =
  | { kind: "profile" }
  | { kind: "manual"; id: string }
  | { kind: "all" };

export const FOCUS_SESSION_STORAGE_KEY = "lokagis_focus_selection_v1";
export const MANUAL_FOCUS_LABEL = "Dipilih manual untuk sesi eksplorasi ini.";

const DEFAULT_FOCUS_SELECTION: FocusSelection = { kind: "profile" };

export function normalizeKecamatanName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^kecamatan\s+/i, "")
    .replace(/\s+/g, " ");
}

export function resolveRankingItemByKecamatanId(
  kecamatanId: string | null | undefined,
  options: KecamatanOption[],
  ranking: KecamatanRankItem[],
): KecamatanRankItem | null {
  const id = kecamatanId?.trim();
  if (!id) return null;

  const option = options.find((item) => item.id === id);
  if (!option) return null;

  const target = normalizeKecamatanName(option.nama);
  return (
    ranking.find((item) => normalizeKecamatanName(item.nama) === target) ??
    null
  );
}

export function resolveProfileFocus(
  profile: BusinessProfile | null | undefined,
  options: KecamatanOption[],
  ranking: KecamatanRankItem[],
): ProfileFocus | null {
  if (!profile) return null;

  const diminati = resolveRankingItemByKecamatanId(
    profile.kecamatanDiminatiId,
    options,
    ranking,
  );
  if (diminati) {
    return {
      item: diminati,
      source: "profile-interest",
      label: "Berdasarkan kecamatan yang Anda minati.",
    };
  }

  if (profile.memilikiUsahaKuliner === true) {
    const usaha = resolveRankingItemByKecamatanId(
      profile.kecamatanUsahaId,
      options,
      ranking,
    );
    if (usaha) {
      return {
        item: usaha,
        source: "profile-business",
        label: "Berdasarkan lokasi usaha Anda.",
      };
    }
  }

  const domisili = resolveRankingItemByKecamatanId(
    profile.kecamatanDomisiliId,
    options,
    ranking,
  );
  if (domisili) {
    return {
      item: domisili,
      source: "profile-domicile",
      label: "Berdasarkan domisili Anda.",
    };
  }

  return null;
}

export function resolveActiveFocus(
  selection: FocusSelection,
  profile: BusinessProfile | null | undefined,
  options: KecamatanOption[],
  ranking: KecamatanRankItem[],
): ActiveFocus | null {
  if (selection.kind === "all") return null;

  if (selection.kind === "manual") {
    const item = ranking.find((entry) => entry.id === selection.id) ?? null;
    if (!item) return null;
    return {
      item,
      source: "manual",
      label: MANUAL_FOCUS_LABEL,
    };
  }

  const profileFocus = resolveProfileFocus(profile, options, ranking);
  if (!profileFocus) return null;
  return {
    item: profileFocus.item,
    source: profileFocus.source,
    label: profileFocus.label,
  };
}

export function getFocusSourceName(source: FocusSource): string {
  switch (source) {
    case "profile-interest":
      return "Kecamatan diminati";
    case "profile-business":
      return "Lokasi usaha";
    case "profile-domicile":
      return "Domisili";
    case "manual":
      return "Dipilih manual";
  }
}

export function getFocusSourceSentence(focus: ActiveFocus): string {
  switch (focus.source) {
    case "profile-interest":
      return `Berdasarkan kecamatan yang Anda minati di ${focus.item.nama}.`;
    case "profile-business":
      return `Berdasarkan lokasi usaha Anda di ${focus.item.nama}.`;
    case "profile-domicile":
      return `Berdasarkan domisili Anda di ${focus.item.nama}.`;
    case "manual":
      return `Berdasarkan pilihan manual Anda di ${focus.item.nama}.`;
  }
}

function isValidFocusSelection(value: unknown): value is FocusSelection {
  if (!value || typeof value !== "object") return false;

  const record = value as { kind?: unknown; id?: unknown };
  if (record.kind === "profile" || record.kind === "all") return true;
  return (
    record.kind === "manual" &&
    typeof record.id === "string" &&
    record.id.trim().length > 0
  );
}

export function readFocusSelection(): FocusSelection {
  if (typeof window === "undefined") return DEFAULT_FOCUS_SELECTION;

  try {
    const raw = window.sessionStorage.getItem(FOCUS_SESSION_STORAGE_KEY);
    if (!raw) return DEFAULT_FOCUS_SELECTION;

    const parsed: unknown = JSON.parse(raw);
    return isValidFocusSelection(parsed) ? parsed : DEFAULT_FOCUS_SELECTION;
  } catch {
    return DEFAULT_FOCUS_SELECTION;
  }
}

export function writeFocusSelection(selection: FocusSelection): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      FOCUS_SESSION_STORAGE_KEY,
      JSON.stringify(selection),
    );
  } catch {
    // ignore storage errors
  }
}

export function clearFocusSelection(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
