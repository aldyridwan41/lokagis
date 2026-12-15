"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Briefcase,
  ArrowRight,
  Store,
  MapPin,
  CheckCircle2,
  Sparkles,
  Info,
  ShieldAlert,
  Search,
  Loader2,
} from "lucide-react";

import ProtectedShell, { useAuthUser } from "@/components/dashboard/protected-shell";
import AppSidebar, { type TabKey } from "@/components/dashboard/app-sidebar";

import { getMarketPotentialOverview } from "@/lib/api/market-potential";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";
import { AuthApiError, logout, updateBusinessProfile } from "@/lib/api/auth";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Dictionary kata kunci jalan/landmark terkenal Kota Makassar untuk deteksi kecamatan otomatis
const KECAMATAN_KEYWORDS: Record<string, string[]> = {
  Rappocini: ["rappocini", "pettarani", "alauddin", "hertasning", "tidung", "buakana", "banta-bantaeng", "karunrung", "minasa upa"],
  Panakkukang: ["panakkukang", "boulevard", "pengayoman", "toddopuli", "karuwisi", "pandang", "masale", "paropo", "mp", "mall panakkukang"],
  Tamalanrea: ["tamalanrea", "perintis", "unhas", "kima", "kapasa", "buntusu", "tamalanrea jaya", "tamalanrea indah"],
  Biringkanaya: ["biringkanaya", "sudiang", "bandara", "mula baru", "dada", "paccerakkang", "bulurokeng", "villa mutiara"],
  Tamalate: ["tamalate", "tanjung bunga", "barombong", "maccini sombala", "parang tambung", "jongaya", "pa'baeng-baeng", "gowa"],
  "Ujung Pandang": ["ujung pandang", "losari", "somba opu", "sudirman", "batu putih", "sawerigading", "mangkura", "pattimura"],
  Mariso: ["mariso", "mario", "mattoanging", "kunjung mae", "tamarunang", "lette", "rajawali"],
  Mamajang: ["mamajang", "sam ratulangi", "kakatua", "labuang baji", "baji gau", "mamajang luar", "pa'batang"],
  Makassar: ["makassar", "bara-baraya", "maradekaya", "maccini", "maccini parang", "vetran utara"],
  Manggala: ["manggala", "antang", "borong", "nipa-nipa", "bangkala", "batuua"],
  Bontoala: ["bontoala", "layang", "parang layang", "bontoala tua", "bontoala parang"],
  Wajo: ["wajo", "tentara pelajar", "andalas", "melayu", "pattunuang", "pasar sentral"],
  Tallo: ["tallo", "kaluku bodoa", "suangga", "pannampu", "lembo", "lakkang"],
  "Ujung Tanah": ["ujung tanah", "paotere", "pelabuhan", "camba berua", "gugus", "totaka"],
  "Kepulauan Sangkarrang": ["sangkarrang", "kodingareng", "barrang lompo", "barrang caddi", "pulau"],
};

export function detectKecamatanFromAddress(alamat: string, availableKecamatans: string[]): string {
  if (!alamat || !alamat.trim() || availableKecamatans.length === 0) {
    return availableKecamatans[0] || "Panakkukang";
  }
  const normalized = alamat.toLowerCase();

  // 1. Direct match dengan nama kecamatan di Kota Makassar
  for (const kec of availableKecamatans) {
    if (normalized.includes(kec.toLowerCase())) {
      return kec;
    }
  }

  // 2. Matching berdasarkan keyword nama jalan/landmark terkenal
  for (const [kec, keywords] of Object.entries(KECAMATAN_KEYWORDS)) {
    const matchedKecName = availableKecamatans.find((k) => k.toLowerCase() === kec.toLowerCase());
    if (matchedKecName) {
      for (const kw of keywords) {
        if (normalized.includes(kw)) {
          return matchedKecName;
        }
      }
    }
  }

  // 3. Fallback ke kecamatan berperingkat teratas atau pertama
  return availableKecamatans[0] || "Panakkukang";
}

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
  const [ranking, setRanking] = useState<KecamatanRankItem[]>([]);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Opsi Mode Profil Usaha: "sudah" (Sudah memiliki lokasi) vs "belum" (Belum memiliki lokasi)
  const [modeLokasi, setModeLokasi] = useState<"sudah" | "belum">(
    storedProfile?.belumMemilikiLokasi ? "belum" : "sudah"
  );

  // Profil Usaha State
  const [namaUsaha, setNamaUsaha] = useState<string>(storedProfile?.namaUsaha ?? "");
  const [alamatUsaha, setAlamatUsaha] = useState<string>(storedProfile?.alamatUsaha ?? "");

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getMarketPotentialOverview();
        if (data.ranking && data.ranking.length > 0) {
          setRanking(data.ranking);
        }
      } catch (err) {
        console.error("Failed to load overview data:", err);
      }
    }
    void loadData();
  }, []);

  const availableKecamatanNames = useMemo(
    () => ranking.map((r) => r.nama),
    [ranking]
  );

  // Deteksi otomatis kecamatan berdasarkan alamat yang diisi pengguna
  const detectedKecamatan = useMemo(() => {
    if (modeLokasi === "belum" || !alamatUsaha.trim()) return null;
    return detectKecamatanFromAddress(alamatUsaha, availableKecamatanNames);
  }, [alamatUsaha, availableKecamatanNames, modeLokasi]);

  const detectedKecData = useMemo(() => {
    if (!detectedKecamatan) return null;
    return ranking.find((r) => r.nama.toLowerCase() === detectedKecamatan.toLowerCase()) || null;
  }, [detectedKecamatan, ranking]);

  const handleTabChange = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    if (tab === "profilUsaha") {
      router.push("/dashboard/profil-usaha");
    } else {
      router.push("/dashboard");
    }
  }, [router]);

  // Handle Submit Form Profil Usaha Wajib
  const handleSubmitProfil = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;

    const isBelum = modeLokasi === "belum";
    const wasOnboarding = !user.hasCompletedBusinessProfile;

    if (!isBelum) {
      if (!namaUsaha.trim()) {
        toast.warning("Mohon isi Nama Usaha Anda terlebih dahulu.");
        return;
      }
      if (!alamatUsaha.trim()) {
        toast.warning("Mohon isi Alamat Usaha Anda terlebih dahulu.");
        return;
      }
    }

    const finalKecamatan = isBelum
      ? "Belum Ditentukan"
      : (detectedKecamatan || availableKecamatanNames[0] || "Panakkukang");

    const payload = {
      namaUsaha: isBelum ? (namaUsaha.trim() || "Usaha Kuliner Baru") : namaUsaha.trim(),
      alamatUsaha: isBelum ? "Belum Memiliki Lokasi Usaha" : alamatUsaha.trim(),
      kecamatanUsaha: finalKecamatan,
      belumMemilikiLokasi: isBelum,
    };

    setIsSaving(true);

    try {
      const result = await updateBusinessProfile(payload);

      setUser({
        ...user,
        hasCompletedBusinessProfile: result.hasCompletedBusinessProfile,
        businessProfile: result.profile,
      });

      if (!wasOnboarding) {
        toast.success("Profil usaha berhasil diperbarui.");
        return;
      }

      if (!isBelum && detectedKecData) {
        toast.success(
          `✓ Profil Disimpan! Alamat terdeteksi di Kecamatan ${detectedKecData.nama} (Potensi ${detectedKecData.kelas.toUpperCase()} • Skor ${detectedKecData.skor}/100). Mengarahkan ke dashboard...`
        );
      } else {
        toast.success("✓ Profil Disimpan. Mengarahkan ke dashboard...");
      }

      router.replace("/dashboard");
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Gagal menyimpan profil usaha.";
      toast.error(message);
      console.error("Failed to save business profile:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("Berhasil keluar.");
    } catch {
      toast.error("Gagal logout");
    } finally {
      router.replace("/auth?mode=login");
    }
  }, [router]);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white font-sans lg:flex-row">
        {/* Fixed Left Sidebar */}
        <AppSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isLoggingOut={isLoggingOut}
          onLogout={() => void handleLogout()}
        />

        {/* Main Content Area */}
        <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8 space-y-8">
          {/* Top Bar Header Banner */}
          <div className="sticky top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#070b11]/90 px-6 py-4 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold text-white">
                    {isProfileComplete ? "Profil Usaha" : "Pengisian Profil Usaha Wajib"}
                  </h1>
                  <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    Sistem Deteksi Alamat Otomatis
                  </span>
                </div>
                <p className="text-xs text-white/60 mt-0.5">
                  Isi nama & alamat usaha Anda. Sistem akan menyesuaikan alamat Anda ke peta kecamatan lokasi secara otomatis.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold border bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>{isProfileComplete ? "Profil Lengkap" : "Pengisian Wajib"}</span>
              </span>
            </div>
          </div>

          {/* MAIN 2-COLUMN FORM GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: FORM INPUTS (7 COLS) */}
            <div className="lg:col-span-7 space-y-6">
              <form onSubmit={handleSubmitProfil} className="rounded-3xl border border-white/10 bg-[#0c121e]/90 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6">
                {/* Header Instruction */}
                <div className="border-b border-white/10 pb-4">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Store className="h-4 w-4 text-emerald-400" />
                    <span>Pilih Kondisi Usaha Anda</span>
                  </h2>
                  <p className="text-xs text-white/50 mt-1 leading-relaxed">
                    Silakan pilih kondisi lokasi usaha Anda di bawah ini:
                  </p>
                </div>

                {/* OPTION SELECTION CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* OPTION 1: Sudah Memiliki Lokasi */}
                  <div
                    onClick={() => setModeLokasi("sudah")}
                    className={cn(
                      "cursor-pointer rounded-2xl border p-4.5 transition-all flex flex-col justify-between space-y-2 select-none",
                      modeLokasi === "sudah"
                        ? "border-emerald-500/60 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Pilihan 1</span>
                      <input
                        type="radio"
                        name="modeLokasiRadio"
                        checked={modeLokasi === "sudah"}
                        onChange={() => setModeLokasi("sudah")}
                        className="h-4 w-4 text-emerald-500 border-white/20 bg-[#0d141c] focus:ring-emerald-500 cursor-pointer"
                      />
                    </div>
                    <h3 className="font-bold text-sm text-white">Sudah Memiliki Lokasi Usaha</h3>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Cukup isi Nama & Alamat Usaha. Kecamatan akan terdeteksi otomatis dari alamat Anda.
                    </p>
                  </div>

                  {/* OPTION 2: Belum Memiliki Lokasi */}
                  <div
                    onClick={() => setModeLokasi("belum")}
                    className={cn(
                      "cursor-pointer rounded-2xl border p-4.5 transition-all flex flex-col justify-between space-y-2 select-none",
                      modeLokasi === "belum"
                        ? "border-emerald-500/60 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Pilihan 2</span>
                      <input
                        type="radio"
                        name="modeLokasiRadio"
                        checked={modeLokasi === "belum"}
                        onChange={() => setModeLokasi("belum")}
                        className="h-4 w-4 text-emerald-500 border-white/20 bg-[#0d141c] focus:ring-emerald-500 cursor-pointer"
                      />
                    </div>
                    <h3 className="font-bold text-sm text-white">Belum Memiliki Lokasi Usaha</h3>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Usaha baru / cari tempat. Tidak wajib mengisi alamat.
                    </p>
                  </div>
                </div>

                {/* FORM INPUTS FOR OPTION 1 (NO KECAMATAN FIELD AS REQUESTED) */}
                {modeLokasi === "sudah" ? (
                  <div className="space-y-5 pt-2 border-t border-white/10 animate-in fade-in duration-200">
                    {/* FIELD 1: Nama Usaha */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-white/90 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Store className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Nama Usaha Kuliner</span>
                        </span>
                        <span className="text-[10px] text-emerald-400 font-bold">*Wajib</span>
                      </label>
                      <input
                        type="text"
                        value={namaUsaha}
                        onChange={(e) => setNamaUsaha(e.target.value)}
                        placeholder="Contoh: Es Teh Solo Pettarani, Coto Makassar H. Daeng"
                        className="w-full rounded-2xl border border-white/15 bg-[#080d14] px-4.5 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                      />
                    </div>

                    {/* FIELD 2: Alamat Usaha (Otomatis Deteksi Kecamatan) */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-white/90 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Alamat Usaha Lengkap</span>
                        </span>
                        <span className="text-[10px] text-emerald-400 font-bold">*Wajib</span>
                      </label>
                      <input
                        type="text"
                        value={alamatUsaha}
                        onChange={(e) => setAlamatUsaha(e.target.value)}
                        placeholder="Contoh: Jl. A. P. Pettarani No. 45, Rappocini ATAU Jl. Boulevard Ruko A, Panakkukang"
                        className="w-full rounded-2xl border border-white/15 bg-[#080d14] px-4.5 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                      />
                      <p className="text-[11px] text-white/50 leading-relaxed">
                        Sistem akan membaca alamat di atas dan secara otomatis mengarahkan peta ke polygon kecamatan yang sesuai.
                      </p>
                    </div>

                    {/* LIVE KECAMATAN DETECTION BADGE */}
                    {alamatUsaha.trim() && detectedKecamatan && (
                      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 flex items-center gap-3 animate-in fade-in duration-300">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                          <Search className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider">
                            Deteksi Wilayah Spasial Otomatis:
                          </p>
                          <p className="text-sm font-extrabold text-white">
                            Kecamatan {detectedKecamatan}
                            {detectedKecData && (
                              <span className="ml-2 text-xs font-normal text-emerald-400">
                                (Skor: {detectedKecData.skor}/100 • Potensi {detectedKecData.kelas.toUpperCase()})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* OPTION 2 NOTICE */
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                      <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>Mode Usaha Baru / Belum Ada Lokasi Terpilih</span>
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed">
                      Anda memilih <strong>Belum memiliki lokasi usaha</strong>. Pengisian alamat tidak diwajibkan. Setelah submit, Peta Potensi akan menyajikan wilayah berkelas <strong>Potensi Tinggi (🟢)</strong> sebagai <em>Wilayah Potensial untuk Dipertimbangkan</em> bagi lokasi usaha baru Anda.
                    </p>
                  </div>
                )}

                {/* FORM SUBMIT BUTTON */}
                <div className="pt-4 border-t border-white/10 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 px-8 py-3.5 text-xs font-extrabold text-[#03110b] hover:from-emerald-400 hover:to-teal-300 transition-all cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.3)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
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
                            : "Simpan Profil & Masuk ke Dashboard"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: DETECTED OUTPUT & INFORMATION (5 COLS) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-white/10 bg-[#0c121e]/90 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6">
                <div className="border-b border-white/10 pb-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Info className="h-4 w-4 text-emerald-400" />
                    <span>Hasil Deteksi Alamat ke Peta</span>
                  </h3>
                </div>

                <div className="space-y-4 text-xs">
                  {modeLokasi === "sudah" ? (
                    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-white/40">Nama Usaha</p>
                        <p className="font-bold text-white mt-0.5">{namaUsaha.trim() || "— (Belum diisi)"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-white/40">Alamat Usaha</p>
                        <p className="font-semibold text-white/80 mt-0.5 truncate">{alamatUsaha.trim() || "— (Belum diisi)"}</p>
                      </div>
                      <div className="pt-2 border-t border-white/10 space-y-2">
                        <p className="text-[10px] uppercase font-bold text-emerald-400">Peta Kecamatan Terhubung</p>
                        <div className="flex items-center justify-between bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                          <span className="font-extrabold text-sm text-white">
                            Kecamatan {detectedKecamatan || "—"}
                          </span>
                          {detectedKecData && (
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                              Skor: {detectedKecData.skor}/100
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-white/40">Status Lokasi</p>
                        <p className="font-bold text-emerald-400 mt-0.5">Belum Memiliki Lokasi (Usaha Baru)</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-white/40">Mengarahkan Ke</p>
                        <p className="font-medium text-white/80 mt-0.5">
                          Peta Potensi Spasial 15 Kecamatan dengan fokus rekomendasi <strong>Wilayah Potensial untuk Dipertimbangkan (🟢)</strong>.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* PRD Rule Note */}
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>Deteksi Geografis Otomatis</span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Alamat yang Anda masukkan dicocokkan secara geografis dengan 15 batas polygon kecamatan Kota Makassar untuk menyajikan skor potensi spasial secara langsung.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
    </div>
  );
}
