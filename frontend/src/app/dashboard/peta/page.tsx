"use client";

import { useState, useEffect, useCallback, useMemo, useRef, type ChangeEvent } from "react";
import {
  Info,
  Map as MapIcon,
  Scale,
  Sparkles,
  User,
} from "lucide-react";

import dynamic from "next/dynamic";

import ProtectedShell, { useAuthUser } from "@/components/dashboard/protected-shell";
import AppSidebar, { type TabKey } from "@/components/dashboard/app-sidebar";
import ProfilToast from "@/components/dashboard/profil-toast";
import NavbarAIAgent from "@/components/dashboard/floating-ai-agent";
import AlternatifWilayahSection from "@/components/dashboard/alternatif-wilayah-section";
import RankingKecamatanSection from "@/components/dashboard/ranking-kecamatan-section";

const PotentialMapV2 = dynamic(() => import("@/components/dashboard/potential-map-v2"), {
  ssr: false,
});

const PETA_SECTION_IDS: TabKey[] = [
  "peta",
  "alternatif",
  "ranking",
  "bandingkan",
  "tentang",
  "profil",
];

import {
  getKecamatanOptions,
  getMarketPotentialOverview,
  type KecamatanOption,
} from "@/lib/api/market-potential";
import type {
  OverviewResponsePayload,
  KecamatanRankItem,
} from "@/lib/types/analisis-pasar";
import { logout } from "@/lib/api/auth";
import {
  clearFocusSelection,
  resolveActiveFocus,
  resolveProfileFocus,
} from "@/lib/focus-wilayah";
import { useFocusSelection } from "@/lib/use-focus-selection";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function DashboardWorkspace() {
  return (
    <ProtectedShell>
      <DashboardContent />
    </ProtectedShell>
  );
}

function DashboardContent() {
  const router = useRouter();
  const { user } = useAuthUser();
  const [activeTab, setActiveTab] = useState<TabKey>("peta");
  const [overview, setOverview] = useState<OverviewResponsePayload | null>(null);
  const [kecamatanOptions, setKecamatanOptions] = useState<KecamatanOption[]>(
    [],
  );
  const { selection, setSelection } = useFocusSelection();
  const [resetViewSignal, setResetViewSignal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const hasStartedInitialLoadRef = useRef(false);

  const ranking = useMemo(() => overview?.ranking ?? [], [overview]);
  const geojson = overview?.geojson ?? null;
  const dataValidated = overview?.validationStatus === "validated";

  const profileFocus = useMemo(
    () =>
      resolveProfileFocus(user.businessProfile, kecamatanOptions, ranking),
    [user.businessProfile, kecamatanOptions, ranking],
  );

  const activeFocus = useMemo(
    () =>
      resolveActiveFocus(
        selection,
        user.businessProfile,
        kecamatanOptions,
        ranking,
      ),
    [selection, user.businessProfile, kecamatanOptions, ranking],
  );

  const selectedKecamatan = activeFocus?.item ?? null;
  const focusLabel = activeFocus?.label ?? null;

  const sortedKecamatanOptions = useMemo(
    () => [...ranking].sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    [ranking]
  );

  // Bandingkan Wilayah State
  const [compareKec1, setCompareKec1] = useState<string>("");
  const [compareKec2, setCompareKec2] = useState<string>("");

  // Map Layer State (Default true once profile is completed per PRD)
  const [isPotentialLayerActive, setIsPotentialLayerActive] = useState<boolean>(true);
  const isBelumMemilikiLokasiUser = user.businessProfile?.belumMemilikiLokasi ?? false;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMarketPotentialOverview();
      setOverview(data);
      if (data.ranking && data.ranking.length > 0) {
        setCompareKec1(data.ranking[0].nama);
        setCompareKec2(data.ranking[1]?.nama || data.ranking[0].nama);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal memuat data potensi pasar";
      console.error("Failed to load overview data:", err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadKecamatanOptions = useCallback(async () => {
    try {
      const options = await getKecamatanOptions();
      if (Array.isArray(options)) {
        setKecamatanOptions(options);
      }
    } catch (err) {
      console.error("Failed to load kecamatan options:", err);
    }
  }, []);

  useEffect(() => {
    if (hasStartedInitialLoadRef.current) return;
    hasStartedInitialLoadRef.current = true;
    void loadData();
    void loadKecamatanOptions();
  }, [loadData, loadKecamatanOptions]);

  const selectManualKecamatan = useCallback(
    (item: KecamatanRankItem) => {
      setSelection({ kind: "manual", id: item.id });
    },
    [setSelection],
  );

  const handleShowAllMakassar = useCallback(() => {
    setSelection({ kind: "all" });
    setResetViewSignal((signal) => signal + 1);
  }, [setSelection]);

  const handleRestoreProfileFocus = useCallback(() => {
    if (!profileFocus) return;
    setSelection({ kind: "profile" });
  }, [profileFocus, setSelection]);

  const scrollToSection = useCallback(
    (tab: TabKey, behavior: ScrollBehavior = "smooth") => {
      if (!PETA_SECTION_IDS.includes(tab)) return;
      setActiveTab(tab);
      if (typeof window !== "undefined") {
        try {
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}#${tab}`,
          );
        } catch {
          // ignore history errors
        }
      }
      const element = document.getElementById(tab);
      if (element) {
        element.scrollIntoView({ behavior, block: "start" });
      }
    },
    [],
  );

  const focusKecamatanAndShowMap = useCallback(
    (item: KecamatanRankItem) => {
      selectManualKecamatan(item);
      setIsPotentialLayerActive(true);
      scrollToSection("peta", "smooth");
    },
    [scrollToSection, selectManualKecamatan],
  );

  const handleAlternativeOpenOnMap = useCallback(
    (kecamatanId: string) => {
      const target = ranking.find((item) => item.id === kecamatanId);
      if (target) focusKecamatanAndShowMap(target);
    },
    [focusKecamatanAndShowMap, ranking],
  );

  const handleRankingSelect = useCallback(
    (item: KecamatanRankItem) => {
      focusKecamatanAndShowMap(item);
    },
    [focusKecamatanAndShowMap],
  );

  const goToMapSection = useCallback(() => {
    scrollToSection("peta", "smooth");
  }, [scrollToSection]);

  const handleMapKecamatanSelect = useCallback(
    (item: KecamatanRankItem | null) => {
      if (!item) {
        setSelection({ kind: "all" });
        return;
      }
      selectManualKecamatan(item);
      setIsPotentialLayerActive(true);
    },
    [selectManualKecamatan, setSelection]
  );

  const handleKecamatanDropdownChange = (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    const selectedId = event.target.value;
    if (!selectedId) {
      handleShowAllMakassar();
      return;
    }
    const found = ranking.find((item) => item.id === selectedId);
    if (found) {
      selectManualKecamatan(found);
    }
  };

  const handleTabChange = useCallback(
    (tab: TabKey) => {
      if (tab === "dashboard") {
        router.push("/dashboard");
        return;
      }
      if (tab === "profilUsaha") {
        router.push("/dashboard/profil-usaha");
        return;
      }
      if (!PETA_SECTION_IDS.includes(tab)) return;
      scrollToSection(tab, "smooth");
    },
    [router, scrollToSection],
  );

  // Restore deep links from Dashboard cards, old routes, or direct hash URLs.
  useEffect(() => {
    if (loading) return;
    let frame = 0;

    const scrollToHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!PETA_SECTION_IDS.includes(hash as TabKey)) return;
      const tab = hash as TabKey;
      setActiveTab(tab);
      frame = window.requestAnimationFrame(() => {
        document.getElementById(tab)?.scrollIntoView({
          behavior: "auto",
          block: "start",
        });
      });
    };

    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);

    return () => {
      window.removeEventListener("hashchange", scrollToHash);
      window.cancelAnimationFrame(frame);
    };
  }, [loading]);

  useEffect(() => {
    if (loading) return;
    const visibility = new Map<string, number>();

    const observerCallback: IntersectionObserverCallback = (entries) => {
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (nearBottom) {
        setActiveTab("profil");
        return;
      }

      entries.forEach((entry) => {
        visibility.set(
          entry.target.id,
          entry.isIntersecting ? entry.intersectionRect.height : 0,
        );
      });

      const best = PETA_SECTION_IDS.map((id) => ({
        id,
        height: visibility.get(id) ?? 0,
      })).sort((a, b) => b.height - a.height)[0];

      if (best && best.height > 0) {
        setActiveTab(best.id);
      }
    };

    const observer = new IntersectionObserver(observerCallback, {
      rootMargin: "-15% 0px -15% 0px",
      threshold: [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1],
    });

    PETA_SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    const handleBottomScroll = () => {
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (nearBottom) setActiveTab("profil");
    };
    window.addEventListener("scroll", handleBottomScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleBottomScroll);
    };
  }, [loading]);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      clearFocusSelection();
      toast.success("Berhasil logout");
    } catch {
      toast.error("Gagal logout");
    } finally {
      router.replace("/auth?mode=login");
    }
  }, [router]);

  const k1Data = ranking.find((r) => r.nama === compareKec1);
  const k2Data = ranking.find((r) => r.nama === compareKec2);

  // Tampilkan error state jika gagal memuat data
  if (!loading && error) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white lg:flex-row">
          <AppSidebar
            activeTab={activeTab}
            onTabChange={handleTabChange}
            isLoggingOut={isLoggingOut}
            onLogout={() => void handleLogout()}
          />
          <main className="min-w-0 max-w-full flex-1 overflow-x-clip p-6 lg:p-8">
            <div className="flex h-[60vh] items-center justify-center">
              <div className="text-center space-y-4 max-w-md">
                <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center mx-auto">
                  <Info className="h-6 w-6 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Gagal Memuat Data</h3>
                <p className="text-sm text-white/50">{error}</p>
                <button
                  onClick={() => {
                    setError(null);
                    setLoading(true);
                    void loadData();
                  }}
                  className="rounded-2xl bg-emerald-500 px-5 py-3 text-xs font-semibold text-[#04140e] hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          </main>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white lg:flex-row">
        <ProfilToast />
        {/* Fixed Left Sidebar */}
        <AppSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isLoggingOut={isLoggingOut}
          onLogout={() => void handleLogout()}
        />

        {/* Main Single Page Workspace Content */}
        <main className="min-w-0 max-w-full flex-1 overflow-x-clip p-6 lg:p-8 space-y-12">
          {/* Top Bar Status Banner */}
          <div className="sticky top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#070b11]/90 px-6 py-4 backdrop-blur-xl shadow-2xl">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <h1 className="text-lg font-semibold text-white">
                  LokaGIS - Peta Potensi Pasar
                </h1>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                15 Kecamatan Kota Makassar • Dynamic AHP Weighted Overlay
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400">
                15 Kecamatan Aktif
              </span>
              <NavbarAIAgent activeKecamatan={selectedKecamatan} />
            </div>
          </div>

          {/* SECTION 1: PETA POTENSI & DETAIL KECAMATAN */}
          <section id="peta" className="scroll-mt-40 lg:scroll-mt-28 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <MapIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-white">Peta Potensi Spasial Pasar Kuliner</h2>
                  <p className="text-xs text-white/60 mt-0.5">
                    💡 Petunjuk: Klik wilayah kecamatan mana saja pada peta di bawah ini untuk melihat statistik detailnya.
                  </p>
                </div>
              </div>

              {selectedKecamatan && (
                <div className="hidden sm:flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs text-emerald-300 shadow-md">
                  <span>Terpilih: <strong>Kecamatan {selectedKecamatan.nama}</strong></span>
                  <span className="text-white/40">•</span>
                  <span>Rank #{selectedKecamatan.rank} (Skor {selectedKecamatan.skor}/100)</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0b121c]/80 p-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="w-full lg:max-w-sm">
                <label
                  htmlFor="peta-kecamatan-select"
                  className="mb-1.5 block text-xs font-semibold text-white/70"
                >
                  Pilih Kecamatan
                </label>
                <select
                  id="peta-kecamatan-select"
                  aria-label="Pilih kecamatan"
                  value={selectedKecamatan?.id ?? ""}
                  onChange={handleKecamatanDropdownChange}
                  className="w-full rounded-xl border border-white/10 bg-[#0d141c] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">Pilih kecamatan...</option>
                  {sortedKecamatanOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      Kecamatan {item.nama}
                    </option>
                  ))}
                </select>
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-[11px] leading-5 text-white/55"
                >
                  {selectedKecamatan
                    ? focusLabel ??
                      "Dipilih manual untuk sesi eksplorasi ini."
                    : "Pilih kecamatan pada peta atau daftar untuk melihat informasi wilayah."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShowAllMakassar}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-white/75 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                >
                  Lihat seluruh Makassar
                </button>
                {profileFocus && (
                  <button
                    type="button"
                    onClick={handleRestoreProfileFocus}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                  >
                    Kembali ke acuan profil
                  </button>
                )}
              </div>
            </div>

            {isBelumMemilikiLokasiUser && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <span>Jelajahi Wilayah Makassar</span>
                  </div>
                  <p className="text-white/70">
                    Gunakan warna kelas potensi sebagai panduan eksplorasi awal.
                    Hasil LokaGIS bersifat relatif antarkecamatan dan bukan
                    rekomendasi lokasi usaha.
                  </p>
                </div>
                <span className="text-[10px] text-white/40 italic shrink-0">
                  *Kalkulasi murni 4 indikator spasial (AHP), bukan klaim lokasi terbaik atau jaminan keberhasilan.
                </span>
              </div>
            )}

            <div className="w-full">
              <PotentialMapV2
                geojson={geojson}
                ranking={ranking}
                selectedKecamatan={selectedKecamatan}
                onKecamatanSelect={handleMapKecamatanSelect}
                isPotentialLayerActive={isPotentialLayerActive}
                onTogglePotentialLayer={setIsPotentialLayerActive}
                isProfileComplete={true}
                resetViewSignal={resetViewSignal}
              />
            </div>
          </section>

          {/* SECTION 2: ALTERNATIF WILAYAH */}
          <AlternatifWilayahSection
            focus={activeFocus}
            ranking={ranking}
            geojson={geojson}
            options={kecamatanOptions}
            dataValidated={dataValidated}
            loading={loading}
            onPickFocus={selectManualKecamatan}
            onOpenOnMap={handleAlternativeOpenOnMap}
            onGoToMap={goToMapSection}
          />

          {/* SECTION 3: RANKING KECAMATAN */}
          <RankingKecamatanSection
            ranking={ranking}
            selectedKecamatan={selectedKecamatan}
            dataValidated={dataValidated}
            onSelectKecamatan={handleRankingSelect}
          />

          {/* SECTION 4: BANDINGKAN WILAYAH */}
          <section id="bandingkan" className="scroll-mt-40 lg:scroll-mt-28 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Scale className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Bandingkan Wilayah</h2>
                  <p className="text-xs text-white/50">Komparasi Nilai Mentah 4 Indikator & Skor Antar Kecamatan</p>
                </div>
              </div>
            </div>

            <div className="w-full rounded-3xl border border-white/10 bg-white/[0.02] p-6">
              <p className="text-xs text-white/50 mb-6">
                Pilih dua kecamatan untuk membandingkan kependudukan, keramaian, persaingan usaha, dan aksesibilitas secara langsung dalam satuan mentah penelitian.
              </p>

              <div className="grid gap-6 md:grid-cols-2">
                {/* Select 1 */}
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-2">
                    Kecamatan Pertama
                  </label>
                  <select
                    value={compareKec1}
                    onChange={(e) => setCompareKec1(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-[#0d141c] p-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {ranking.map((r) => (
                      <option key={r.id} value={r.nama}>
                        Rank #{r.rank} - {r.nama} ({r.skor}/100)
                      </option>
                    ))}
                  </select>

                  {k1Data && (
                    <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <h3 className="text-lg font-bold text-emerald-400">{k1Data.nama}</h3>
                        <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                          Rank #{k1Data.rank} • Skor {k1Data.skor}/100 • Potensi {k1Data.kelas.toUpperCase()}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Kepadatan Penduduk:</span>
                          <span className="font-semibold text-white">{k1Data.ringkasanData.kepadatanPenduduk.toLocaleString()} jiwa/km²</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Kepadatan POI:</span>
                          <span className="font-semibold text-emerald-400">{k1Data.ringkasanData.poi} titik/km²</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Usaha Kuliner Sejenis:</span>
                          <span className="font-semibold text-amber-400">{k1Data.ringkasanData.jumlahUmkmKompetitor} titik/km²</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-white/50">Aksesibilitas:</span>
                          <span className="font-semibold text-blue-400">{k1Data.ringkasanData.aksesibilitas} km jalan/km²</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Select 2 */}
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-2">
                    Kecamatan Kedua
                  </label>
                  <select
                    value={compareKec2}
                    onChange={(e) => setCompareKec2(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-[#0d141c] p-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {ranking.map((r) => (
                      <option key={r.id} value={r.nama}>
                        Rank #{r.rank} - {r.nama} ({r.skor}/100)
                      </option>
                    ))}
                  </select>

                  {k2Data && (
                    <div className="mt-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <h3 className="text-lg font-bold text-blue-400">{k2Data.nama}</h3>
                        <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-300">
                          Rank #{k2Data.rank} • Skor {k2Data.skor}/100 • Potensi {k2Data.kelas.toUpperCase()}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Kepadatan Penduduk:</span>
                          <span className="font-semibold text-white">{k2Data.ringkasanData.kepadatanPenduduk.toLocaleString()} jiwa/km²</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Kepadatan POI:</span>
                          <span className="font-semibold text-emerald-400">{k2Data.ringkasanData.poi} titik/km²</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                          <span className="text-white/50">Usaha Kuliner Sejenis:</span>
                          <span className="font-semibold text-amber-400">{k2Data.ringkasanData.jumlahUmkmKompetitor} titik/km²</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-white/50">Aksesibilitas:</span>
                          <span className="font-semibold text-blue-400">{k2Data.ringkasanData.aksesibilitas} km jalan/km²</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: TENTANG DATA */}
          <section id="tentang" className="scroll-mt-40 lg:scroll-mt-28 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Info className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Tentang Data & Metodologi Penelitian</h2>
                  <p className="text-xs text-white/50">Kerangka Ilmiah, Metode Pembobotan & Klasifikasi Potensi Pasar</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 space-y-6">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400">
                  <Sparkles className="h-4 w-4" />
                  <span>Landasan Metodologi Web GIS LokaGIS</span>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Integrasi AHP, Min-Max Normalization, dan Equal Interval Classification
                </h3>
                <p className="text-xs text-white/70 leading-relaxed">
                  LokaGIS menganalisis 4 indikator spasial dari 15 kecamatan Kota Makassar. Nilai mentah dinormalisasi (Min-Max) dan dibobot dengan AHP, lalu dikelompokkan menjadi tiga kelas potensi: rendah, sedang, dan tinggi.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-1">
                  <p className="text-[10px] text-emerald-400 uppercase font-bold">1. Sumber Data</p>
                  <p className="text-xs font-bold text-white">BPS Kota Makassar & OpenStreetMap</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-1">
                  <p className="text-[10px] text-emerald-400 uppercase font-bold">2. Normalisasi</p>
                  <p className="text-xs font-bold text-white">Min-Max (0–100)</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-1">
                  <p className="text-[10px] text-amber-400 uppercase font-bold">3. Pembobotan AHP</p>
                  <p className="text-xs font-bold text-white">Menunggu Penilaian Pakar</p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-1">
                  <p className="text-[10px] text-blue-400 uppercase font-bold">4. Batas Interpretasi</p>
                  <p className="text-xs font-bold text-white">Rekomendasi Spasial</p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 6: PROFIL AKUN */}
          <section id="profil" className="scroll-mt-40 lg:scroll-mt-28 space-y-4 pb-12">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Profil Akun Pengguna</h2>
                  <p className="text-xs text-white/50">Informasi Akun & Sesi Workspace Active</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 max-w-xl">
              <div className="flex items-center gap-4 border-b border-white/10 pb-6 mb-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xl border border-emerald-500/30">
                  UMKM
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Pengguna LokaGIS</h3>
                  <p className="text-xs text-emerald-400 font-medium">Paket Akun: Business Market GIS</p>
                  <p className="text-xs text-white/50 mt-1">Sesi Aktif: Kota Makassar 15 Kecamatan</p>
                </div>
              </div>

              <button
                onClick={() => void handleLogout()}
                className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
              >
                Keluar dari Sesi
              </button>
            </div>
          </section>
        </main>
    </div>
  );
}
