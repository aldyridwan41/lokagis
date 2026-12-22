import {
  updateBusinessProfile,
  type AuthenticatedUser,
} from "@/lib/api/auth";

export const LEGACY_PROFILE_STORAGE_KEY = "lokagis_profil_usaha";

export type LegacyBusinessProfile = {
  namaUsaha: string;
  alamatUsaha: string;
  kecamatanUsaha: string;
  belumMemilikiLokasi: boolean;
};

export function readLegacyBusinessProfile(): LegacyBusinessProfile | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(LEGACY_PROFILE_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as {
      namaUsaha?: unknown;
      alamatUsaha?: unknown;
      kecamatanUsaha?: unknown;
      belumMemilikiLokasi?: unknown;
    } | null;
    if (!parsed || typeof parsed !== "object") return null;

    const namaUsaha =
      typeof parsed.namaUsaha === "string" ? parsed.namaUsaha.trim() : "";
    const alamatUsaha =
      typeof parsed.alamatUsaha === "string" ? parsed.alamatUsaha.trim() : "";
    const kecamatanUsaha =
      typeof parsed.kecamatanUsaha === "string"
        ? parsed.kecamatanUsaha.trim()
        : "";
    const belumMemilikiLokasi = Boolean(parsed.belumMemilikiLokasi);

    if (belumMemilikiLokasi) {
      return {
        namaUsaha: namaUsaha || "Usaha Kuliner Baru",
        alamatUsaha: alamatUsaha || "Belum Memiliki Lokasi Usaha",
        kecamatanUsaha: kecamatanUsaha || "Belum Ditentukan",
        belumMemilikiLokasi: true,
      };
    }

    if (namaUsaha && alamatUsaha && kecamatanUsaha) {
      return {
        namaUsaha,
        alamatUsaha,
        kecamatanUsaha,
        belumMemilikiLokasi: false,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export async function syncLegacyBusinessProfile(
  user: AuthenticatedUser,
): Promise<{ user: AuthenticatedUser; migrated: boolean }> {
  if (user.hasCompletedBusinessProfile || user.businessProfile) {
    return { user, migrated: false };
  }

  const legacyProfile = readLegacyBusinessProfile();
  if (!legacyProfile) {
    return { user, migrated: false };
  }

  try {
    const result = await updateBusinessProfile(legacyProfile);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
    }

    return {
      user: {
        ...user,
        hasCompletedBusinessProfile: result.hasCompletedBusinessProfile,
        businessProfile: result.profile,
      },
      migrated: true,
    };
  } catch {
    return { user, migrated: false };
  }
}

export function clearLegacyBusinessProfile() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function archiveLegacyBusinessProfile() {
  if (typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(LEGACY_PROFILE_STORAGE_KEY);
    if (!raw) return;

    window.localStorage.setItem(
      `${LEGACY_PROFILE_STORAGE_KEY}_backup`,
      raw,
    );
    window.localStorage.removeItem(LEGACY_PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
