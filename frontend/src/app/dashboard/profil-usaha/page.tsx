"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  ArrowRight,
  Store,
  MapPin,
  CheckCircle2,
  Sparkles,
  Info,
  ShieldAlert,
  Loader2,
} from "lucide-react";

import ProtectedShell, { useAuthUser } from "@/components/dashboard/protected-shell";
import AppSidebar, { type TabKey } from "@/components/dashboard/app-sidebar";
import NavbarAIAgent from "@/components/dashboard/floating-ai-agent";

import {
  getKecamatanOptions,
  type KecamatanOption,
} from "@/lib/api/market-potential";
import {
  AuthApiError,
  logout,
  updateBusinessProfile,
  type UpdateBusinessProfilePayload,
} from "@/lib/api/auth";
import { clearFocusSelection } from "@/lib/focus-wilayah";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type StatusUsaha = "" | "sudah" | "belum";

const LEGACY_PLACEHOLDERS = new Set([
  "belum ditentukan",
  "belum memiliki lokasi usaha",
  "usaha kuliner baru",
]);

export default function ProfilUsahaPage() {
  return (
    <ProtectedShell>
      <ProfilUsahaContent />
    </ProtectedShell>
  );
}

function ProfilUsahaContent() {
  const router = useRouter();
  const { user, setUser } = useAuthUser();
  const isProfileComplete = user.hasCompletedBusinessProfile;
  const storedProfile = user.businessProfile;

  const [activeTab, setActiveTab] = useState<TabKey>("profilUsaha");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [kecamatanOptions, setKecamatanOptions] = useState<KecamatanOption[]>(
    [],
  );
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [statusUsaha, setStatusUsaha] = useState<StatusUsaha>(
    storedProfile?.memilikiUsahaKuliner === true
      ? "sudah"
      : storedProfile?.memilikiUsahaKuliner === false
        ? "belum"
        : "",
  );
  const [namaUsaha, setNamaUsaha] = useState<string>(
    storedProfile?.namaUsaha ?? "",
  );
  const [kecamatanUsahaId, setKecamatanUsahaId] = useState<string>(
    storedProfile?.kecamatanUsahaId ?? "",
  );
  const [kecamatanDiminatiId, setKecamatanDiminatiId] = useState<string>(
    storedProfile?.kecamatanDiminatiId ?? "",
  );
  const [alamatRumah, setAlamatRumah] = useState<string>(
    storedProfile?.alamatRumah ?? "",
  );
  const [kecamatanDomisiliId, setKecamatanDomisiliId] = useState<string>(
    storedProfile?.kecamatanDomisiliId ?? "",
  );

  const loadKecamatanOptions = useCallback(async () => {
    setIsLoadingOptions(true);
    setOptionsError(null);

    try {
      const options = await getKecamatanOptions();
      if (!Array.isArray(options)) {
        throw new Error("Format daftar kecamatan tidak valid.");
      }
      setKecamatanOptions(
        [...options].sort((a, b) => a.nama.localeCompare(b.nama, "id")),
      );
    } catch (err) {
      setOptionsError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar kecamatan. Silakan coba lagi.",
      );
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    void loadKecamatanOptions();
  }, [loadKecamatanOptions]);

  const kecamatanNameById = useMemo(
    () => new Map(kecamatanOptions.map((item) => [item.id, item.nama])),
    [kecamatanOptions],
  );

  const alamatRumahError =
    alamatRumah.trim().length > 0 && !kecamatanDomisiliId
      ? "Kecamatan domisili wajib dipilih jika alamat rumah diisi."
      : null;

  const hasLegacyUnverifiedBusinessDistrict = Boolean(
    storedProfile?.kecamatanUsaha &&
      !storedProfile.kecamatanUsahaId &&
      !LEGACY_PLACEHOLDERS.has(storedProfile.kecamatanUsaha.toLowerCase()),
  );

  const focusPreview = useMemo(() => {
    const namaDiminati = kecamatanNameById.get(kecamatanDiminatiId);
    if (namaDiminati) {
      return {
        nama: namaDiminati,
        label: "Berdasarkan kecamatan yang Anda minati.",
        source: "Kecamatan diminati",
      };
    }

    if (statusUsaha === "sudah") {
      const namaLokasiUsaha = kecamatanNameById.get(kecamatanUsahaId);
      if (namaLokasiUsaha) {
        return {
          nama: namaLokasiUsaha,
          label: "Berdasarkan lokasi usaha Anda.",
          source: "Lokasi usaha",
        };
      }
    }

    const namaDomisili = kecamatanNameById.get(kecamatanDomisiliId);
    if (namaDomisili) {
      return {
        nama: namaDomisili,
        label: "Berdasarkan domisili Anda.",
        source: "Domisili",
      };
    }

    return null;
  }, [
    kecamatanDiminatiId,
    kecamatanDomisiliId,
    kecamatanNameById,
    kecamatanUsahaId,
    statusUsaha,
  ]);

  const handleTabChange = useCallback(
    (tab: TabKey) => {
      setActiveTab(tab);
      if (tab === "profilUsaha") {
        router.push("/dashboard/profil-usaha");
      } else {
        router.push("/dashboard");
      }
    },
    [router],
  );

  const handleStatusChange = (value: Exclude<StatusUsaha, "">) => {
    setStatusUsaha(value);
    setValidationError(null);
    if (value === "belum") {
      setNamaUsaha("");
      setKecamatanUsahaId("");
    }
  };

  const handleSubmitProfil = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;

    setValidationError(null);

    if (!statusUsaha) {
      const message = "Pilih status usaha terlebih dahulu.";
      setValidationError(message);
      toast.warning(message);
      return;
    }

    if (isLoadingOptions) {
      const message = "Daftar kecamatan masih dimuat. Silakan tunggu sebentar.";
      setValidationError(message);
      toast.warning(message);
      return;
    }

    if (optionsError) {
      const message =
        "Daftar kecamatan belum tersedia. Muat ulang daftar sebelum menyimpan profil.";
      setValidationError(message);
      toast.error(message);
      return;
    }

    if (alamatRumah.trim().length > 0 && !kecamatanDomisiliId) {
      const message =
        "Kecamatan domisili wajib dipilih jika alamat rumah diisi.";
      setValidationError(message);
      toast.warning(message);
      return;
    }

    for (const id of [
      kecamatanUsahaId,
      kecamatanDiminatiId,
      kecamatanDomisiliId,
    ]) {
      if (id && !kecamatanNameById.has(id)) {
        const message =
          "Pilih kecamatan yang valid dari daftar 15 kecamatan Kota Makassar.";
        setValidationError(message);
        toast.warning(message);
        return;
      }
    }

    const isSudah = statusUsaha === "sudah";
    const payload: UpdateBusinessProfilePayload = {
      memilikiUsahaKuliner: isSudah,
      namaUsaha: isSudah ? namaUsaha.trim() || null : null,
      kecamatanUsahaId: isSudah ? kecamatanUsahaId || null : null,
      kecamatanDiminatiId: kecamatanDiminatiId || null,
      alamatRumah: alamatRumah.trim() || null,
      kecamatanDomisiliId: kecamatanDomisiliId || null,
    };

    setIsSaving(true);

    try {
      const result = await updateBusinessProfile(payload);

      setUser({
        ...user,
        hasCompletedBusinessProfile: result.hasCompletedBusinessProfile,
        businessProfile: result.profile,
      });

      if (!isProfileComplete) {
        toast.success("Profil berhasil disimpan. Mengarahkan ke dashboard...");
        router.replace("/dashboard");
        return;
      }

      toast.success("Profil berhasil diperbarui.");
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Gagal menyimpan profil. Silakan coba lagi.";
      setValidationError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      clearFocusSelection();
      toast.success("Berhasil keluar.");
    } catch {
      toast.error("Gagal logout");
    } finally {
      router.replace("/auth?mode=login");
    }
  }, [router]);

  const selectClassName =
    "w-full rounded-2xl border border-white/15 bg-[#080d14] px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white font-sans lg:flex-row">
      <AppSidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />

      <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8 space-y-8">
        <div className="sticky top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#070b11]/90 px-6 py-4 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-white">
                  Profil Lokasi Pengguna
                </h1>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Acuan Fokus Wilayah
                </span>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                Simpan informasi usaha, kecamatan diminati, dan domisili untuk
                membantu peta memilih acuan wilayah secara otomatis.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold border bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {isProfileComplete ? "Profil Lengkap" : "Belum Lengkap"}
              </span>
            </span>
            <Link
              href="/dashboard/peta"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-400" />
              <span>Jelajahi Peta</span>
            </Link>
            <NavbarAIAgent activeKecamatan={null} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSubmitProfil}
              className="rounded-3xl border border-white/10 bg-[#0c121e]/90 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6"
              noValidate
            >
              <div className="border-b border-white/10 pb-4">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Store className="h-4 w-4 text-emerald-400" />
                  <span>Status Usaha Kuliner</span>
                </h2>
                <p className="text-xs text-white/50 mt-1 leading-relaxed">
                  Pilih salah satu kondisi usaha Anda. Informasi ini wajib
                  dipilih saat menyimpan profil.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label
                  className={cn(
                    "cursor-pointer rounded-2xl border p-4 transition-all flex flex-col gap-2 select-none",
                    statusUsaha === "sudah"
                      ? "border-emerald-500/60 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      Pilihan 1
                    </span>
                    <input
                      type="radio"
                      name="statusUsaha"
                      value="sudah"
                      checked={statusUsaha === "sudah"}
                      onChange={() => handleStatusChange("sudah")}
                      className="h-4 w-4 text-emerald-500 border-white/20 bg-[#0d141c] focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                  <h3 className="font-bold text-sm text-white">
                    Sudah memiliki usaha kuliner
                  </h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Isi nama usaha dan/atau kecamatan lokasi usaha jika
                    tersedia. Keduanya opsional.
                  </p>
                </label>

                <label
                  className={cn(
                    "cursor-pointer rounded-2xl border p-4 transition-all flex flex-col gap-2 select-none",
                    statusUsaha === "belum"
                      ? "border-emerald-500/60 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      Pilihan 2
                    </span>
                    <input
                      type="radio"
                      name="statusUsaha"
                      value="belum"
                      checked={statusUsaha === "belum"}
                      onChange={() => handleStatusChange("belum")}
                      className="h-4 w-4 text-emerald-500 border-white/20 bg-[#0d141c] focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                  <h3 className="font-bold text-sm text-white">
                    Belum memiliki usaha kuliner
                  </h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">
                    Nama dan lokasi usaha tidak digunakan. Anda tetap dapat
                    mengisi kecamatan diminati dan domisili.
                  </p>
                </label>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
                >
                  {validationError}
                </div>
              )}

              {statusUsaha === "sudah" && (
                <div className="space-y-5 pt-2 border-t border-white/10">
                  <div className="space-y-2">
                    <label
                      htmlFor="profil-nama-usaha"
                      className="block text-xs font-bold text-white/90"
                    >
                      Nama Usaha Kuliner{" "}
                      <span className="font-normal text-white/40">
                        (opsional)
                      </span>
                    </label>
                    <input
                      id="profil-nama-usaha"
                      type="text"
                      value={namaUsaha}
                      onChange={(e) => {
                        setNamaUsaha(e.target.value);
                        setValidationError(null);
                      }}
                      placeholder="Contoh: Es Teh Solo Pettarani"
                      maxLength={150}
                      className="w-full rounded-2xl border border-white/15 bg-[#080d14] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="profil-kecamatan-usaha"
                      className="block text-xs font-bold text-white/90"
                    >
                      Kecamatan Lokasi Usaha{" "}
                      <span className="font-normal text-white/40">
                        (opsional)
                      </span>
                    </label>
                    <select
                      id="profil-kecamatan-usaha"
                      value={kecamatanUsahaId}
                      onChange={(e) => {
                        setKecamatanUsahaId(e.target.value);
                        setValidationError(null);
                      }}
                      disabled={isLoadingOptions || Boolean(optionsError)}
                      className={selectClassName}
                    >
                      <option value="">Belum memilih kecamatan</option>
                      {kecamatanOptions.map((item) => (
                        <option key={item.id} value={item.id}>
                          Kecamatan {item.nama}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-white/50 leading-relaxed">
                      Pilih langsung dari 15 kecamatan Kota Makassar. Kecamatan
                      tidak ditebak dari alamat.
                    </p>
                    {hasLegacyUnverifiedBusinessDistrict && (
                      <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                        Data kecamatan lokasi usaha lama belum terverifikasi
                        sebagai pilihan terstruktur. Pilih ulang kecamatan jika
                        ingin menjadikannya acuan fokus.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {statusUsaha === "belum" && (
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-white/75 leading-relaxed">
                  Anda memilih belum memiliki usaha kuliner. Nama dan lokasi
                  usaha tidak disimpan sebagai acuan fokus; kecamatan diminati
                  dan domisili tetap dapat diisi.
                </div>
              )}

              <div className="space-y-5 pt-4 border-t border-white/10">
                <div className="space-y-2">
                  <label
                    htmlFor="profil-kecamatan-diminati"
                    className="block text-xs font-bold text-white/90"
                  >
                    Kecamatan yang Diminati{" "}
                    <span className="font-normal text-white/40">
                      (opsional)
                    </span>
                  </label>
                  <select
                    id="profil-kecamatan-diminati"
                    value={kecamatanDiminatiId}
                    onChange={(e) => {
                      setKecamatanDiminatiId(e.target.value);
                      setValidationError(null);
                    }}
                    disabled={isLoadingOptions || Boolean(optionsError)}
                    className={selectClassName}
                  >
                    <option value="">Belum memilih kecamatan</option>
                    {kecamatanOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        Kecamatan {item.nama}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-white/50 leading-relaxed">
                    Opsional untuk semua pengguna. Kecamatan yang diminati
                    menjadi prioritas pertama fokus peta.
                  </p>
                </div>

                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-white/90">
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Informasi Domisili</span>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="profil-alamat-rumah"
                      className="block text-xs font-semibold text-white/80"
                    >
                      Alamat Rumah{" "}
                      <span className="font-normal text-white/40">
                        (opsional)
                      </span>
                    </label>
                    <input
                      id="profil-alamat-rumah"
                      type="text"
                      value={alamatRumah}
                      onChange={(e) => {
                        setAlamatRumah(e.target.value);
                        setValidationError(null);
                      }}
                      placeholder="Contoh: Jl. A. P. Pettarani No. 12"
                      maxLength={300}
                      className="w-full rounded-2xl border border-white/15 bg-[#080d14] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                    />
                    <p className="text-[11px] text-white/50 leading-relaxed">
                      Alamat rumah hanya disimpan sebagai informasi profil dan
                      tidak dipakai untuk menebak kecamatan atau menghitung
                      potensi.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="profil-kecamatan-domisili"
                      className="block text-xs font-semibold text-white/80"
                    >
                      Kecamatan Domisili{" "}
                      <span className="font-normal text-white/40">
                        (opsional, wajib jika alamat rumah diisi)
                      </span>
                    </label>
                    <select
                      id="profil-kecamatan-domisili"
                      value={kecamatanDomisiliId}
                      onChange={(e) => {
                        setKecamatanDomisiliId(e.target.value);
                        setValidationError(null);
                      }}
                      disabled={isLoadingOptions || Boolean(optionsError)}
                      aria-invalid={Boolean(alamatRumahError)}
                      className={selectClassName}
                    >
                      <option value="">Belum memilih kecamatan</option>
                      {kecamatanOptions.map((item) => (
                        <option key={item.id} value={item.id}>
                          Kecamatan {item.nama}
                        </option>
                      ))}
                    </select>
                    {alamatRumahError && (
                      <p
                        role="alert"
                        className="text-[11px] text-rose-300 leading-relaxed"
                      >
                        {alamatRumahError}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {isLoadingOptions && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex items-center gap-2 text-xs text-white/60">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Memuat daftar 15 kecamatan Kota Makassar...</span>
                </div>
              )}

              {optionsError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3 text-xs text-rose-100"
                >
                  <p>Gagal memuat daftar kecamatan: {optionsError}</p>
                  <button
                    type="button"
                    onClick={() => void loadKecamatanOptions()}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Coba Muat Ulang
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                {!isProfileComplete && (
                  <Link
                    href="/dashboard/peta"
                    className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white/60 hover:text-emerald-300 transition-colors"
                  >
                    <span>Lewati untuk sekarang dan jelajahi peta</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button
                  type="submit"
                  disabled={
                    isSaving || isLoadingOptions || Boolean(optionsError)
                  }
                  className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 px-8 py-3.5 text-xs font-extrabold text-[#03110b] hover:from-emerald-400 hover:to-teal-300 transition-all cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.3)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {isProfileComplete
                          ? "Simpan Perubahan"
                          : "Simpan Profil"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#0c121e]/90 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6">
              <div className="border-b border-white/10 pb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>Acuan Fokus Wilayah</span>
                </h3>
              </div>

              {focusPreview ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1.5">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-emerald-300">
                    {focusPreview.source}
                  </p>
                  <p className="text-sm font-extrabold text-white">
                    Kecamatan {focusPreview.nama}
                  </p>
                  <p className="text-[11px] text-white/65">
                    {focusPreview.label}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-1.5">
                  <p className="text-sm font-bold text-white">
                    Belum ada acuan wilayah
                  </p>
                  <p className="text-[11px] text-white/55 leading-relaxed">
                    Peta akan menampilkan seluruh wilayah Kota Makassar tanpa
                    memilih kecamatan secara otomatis.
                  </p>
                </div>
              )}

              <div className="space-y-2.5 text-xs">
                <p className="text-[10px] uppercase font-bold tracking-wider text-white/40">
                  Urutan Prioritas Fokus
                </p>
                <div className="space-y-2 text-white/70">
                  <p>1. Kecamatan yang diminati</p>
                  <p>2. Kecamatan lokasi usaha</p>
                  <p>3. Kecamatan domisili</p>
                  <p>4. Seluruh Kota Makassar jika semuanya kosong</p>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>Kecamatan Tidak Ditebak dari Alamat</span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  Pilih kecamatan secara langsung dari 15 kecamatan Kota
                  Makassar. Alamat rumah tidak digunakan untuk membuat titik
                  peta, geocoding, atau perhitungan potensi pasar.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#0c121e]/90 p-6 backdrop-blur-2xl shadow-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Info className="h-4 w-4 text-emerald-400" />
                <span>Tentang Fokus Wilayah</span>
              </div>
              <p className="text-[11px] text-white/55 leading-relaxed">
                Fokus wilayah hanya mengatur kecamatan yang disorot saat peta
                dibuka. Anda tetap dapat memilih kecamatan lain melalui peta,
                dropdown, atau daftar. Skor dan kelas potensi pasar tidak
                berubah karena pilihan profil.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
