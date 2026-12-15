"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  BarChart3,
  Briefcase,
  Info,
  Map as MapIcon,
  Scale,
  Sparkles,
  User,
  Users,
  MapPinned,
  Store,
  Navigation,
  Trophy,
  ArrowRight,
  SlidersHorizontal,
  Lock,
} from "lucide-react";

import dynamic from "next/dynamic";

import ProtectedShell from "@/components/dashboard/protected-shell";
import AppSidebar, { type TabKey } from "@/components/dashboard/app-sidebar";
import RankingChart from "@/components/dashboard/ranking-chart";
import ProfilToast from "@/components/dashboard/profil-toast";
import { KecamatanDetailPanel } from "@/components/dashboard/kecamatan-detail-panel";

const PotentialMapV2 = dynamic(() => import("@/components/dashboard/potential-map-v2"), {
  ssr: false,
});

import { getMarketPotentialOverview } from "@/lib/api/market-potential";
import type {
  OverviewResponsePayload,
  KecamatanRankItem,
} from "@/lib/types/analisis-pasar";
import { logout } from "@/lib/api/auth";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function DashboardWorkspace() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("peta");
  const [overview, setOverview] = useState<OverviewResponsePayload | null>(null);
  const [selectedKecamatan, setSelectedKecamatan] = useState<KecamatanRankItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profileChecked, setProfileChecked] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);
  const toastShownRef = useRef(false);

  // Bandingkan Wilayah State
  const [compareKec1, setCompareKec1] = useState<string>("");
  const [compareKec2, setCompareKec2] = useState<string>("");

  // Map Layer State (Default true once profile is completed per PRD)
  const [isPotentialLayerActive, setIsPotentialLayerActive] = useState<boolean>(true);
  const [isBelumMemilikiLokasiUser, setIsBelumMemilikiLokasiUser] = useState<boolean>(false);
  const [userKecamatanUsahaName, setUserKecamatanUsahaName] = useState<string>("");

  // Cek profil usaha & Pengalihan Wajib
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lokagis_profil_usaha");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed.belumMemilikiLokasi ||
          (parsed.namaUsaha?.trim() && parsed.alamatUsaha?.trim() && parsed.kecamatanUsaha?.trim())
        ) {
          setProfileComplete(true);
          setIsBelumMemilikiLokasiUser(Boolean(parsed.belumMemilikiLokasi));
          setUserKecamatanUsahaName(parsed.kecamatanUsaha || "");
        } else {
          setProfileComplete(false);
        }
      } else {
        setProfileComplete(false);
      }
    } catch {
      setProfileComplete(false);
    } finally {
      setProfileChecked(true);
    }
  }, []);

  // Wajib selesaikan profil usaha sebelum masuk Peta Potensi (PRD Requirement)
  useEffect(() => {
    if (profileChecked && !profileComplete) {
      router.replace("/dashboard/profil-usaha");
    }
  }, [profileChecked, profileComplete, router]);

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

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Set highlight/fokus kecamatan usaha jika user sudah memiliki lokasi
  useEffect(() => {
    if (!profileComplete || !overview?.ranking || overview.ranking.length === 0) return;
    try {
      const saved = localStorage.getItem("lokagis_profil_usaha");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.belumMemilikiLokasi && parsed.kecamatanUsaha) {
          const found = overview.ranking.find(
            (r) => r.nama.toLowerCase() === parsed.kecamatanUsaha.toLowerCase()
          );
          if (found) {
            setSelectedKecamatan(found);
          }
        }
      }
    } catch {
      // ignore
    }
  }, [profileComplete, overview]);

  const handleTabChange = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    // Jika tab adalah profilUsaha, navigasi ke halaman profil usaha
    if (tab === "profilUsaha") {
      router.push("/dashboard/profil-usaha");
      return;
    }
    // Untuk tab lainnya, scroll ke section
    const element = document.getElementById(tab);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [router]);

  useEffect(() => {
    if (loading) return;
    const sectionIds: TabKey[] = ["peta", "ranking", "bandingkan", "tentang", "profil"];
    const observerCallback: IntersectionObserverCallback = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveTab(entry.target.id as TabKey);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, {
      rootMargin: "-20% 0px -50% 0px",
      threshold: 0.1,
    });

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [loading]);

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

  const ranking = overview?.ranking || [];
  const geojson = overview?.geojson || null;

  const k1Data = ranking.find((r) => r.nama === compareKec1);
  const k2Data = ranking.find((r) => r.nama === compareKec2);

  // Tampilkan error state jika gagal memuat data
  if (!loading && error && profileChecked) {
    return (
      <ProtectedShell>
        <div className="relative flex min-h-screen bg-[#070b11] text-white">
          <AppSidebar
            activeTab={activeTab}
            onTabChange={handleTabChange}
            isLoggingOut={isLoggingOut}
            onLogout={() => void handleLogout()}
          />
          <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-6 lg:p-8">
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
      </ProtectedShell>
    );
  }

  // Jangan render konten sebelum pengecekan profil selesai
  if (!profileChecked) {
    return (
      <ProtectedShell>
        <div className="relative flex min-h-screen bg-[#070b11] text-white">
          <AppSidebar
            activeTab={activeTab}
            onTabChange={handleTabChange}
            isLoggingOut={isLoggingOut}
            onLogout={() => void handleLogout()}
          />
          <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-6 lg:p-8">
            <div className="flex h-[60vh] items-center justify-center">
              <div className="text-center space-y-3">
                <div className="h-8 w-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm text-white/50">Memeriksa profil usaha...</p>
              </div>
            </div>
          </main>
        </div>
      </ProtectedShell>
    );
  }

  return (
    <ProtectedShell>
      <div className="relative flex min-h-screen bg-[#070b11] text-white">
        <ProfilToast />
        {/* Fixed Left Sidebar */}
        <AppSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isLoggingOut={isLoggingOut}
          onLogout={() => void handleLogout()}
        />

        {/* Main Single Page Workspace Content */}
        <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-6 lg:p-8 space-y-12">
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

            <div className="flex items-center gap-3">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400">
                15 Kecamatan Aktif
              </span>
            </div>
          </div>

          {/* SECTION 1: PETA POTENSI & DETAIL KECAMATAN */}
          <section id="peta" className="scroll-mt-24 space-y-4">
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

            {isBelumMemilikiLokasiUser && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <span>Wilayah Potensial untuk Dipertimbangkan</span>
                  </div>
                  <p className="text-white/70">
                    Wilayah berkelas <strong>Potensi Tinggi (🟢)</strong> disajikan sebagai rekomendasi bahan pertimbangan tempat usaha baru Anda.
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
                onKecamatanSelect={(item) => {
                  setSelectedKecamatan(item);
                  if (item && profileComplete) setIsPotentialLayerActive(true);
                }}
                isPotentialLayerActive={isPotentialLayerActive}
                onTogglePotentialLayer={setIsPotentialLayerActive}
                isProfileComplete={profileComplete}
              />
            </div>
          </section>

          {/* SECTION 2: RANKING KECAMATAN */}
          <section id="ranking" className="scroll-mt-24 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-white">Peringkat Potensi Pasar Kecamatan (1 - 15)</h2>
                  <p className="text-xs text-white/60 mt-0.5">
                    Peringkat berdasarkan total skor potensi pasar 4 indikator spasial (*Bukan klaim lokasi terbaik atau jaminan keberhasilan)
                  </p>
                </div>
              </div>
            </div>

            {profileComplete ? (
              <div className="w-full rounded-3xl border border-white/10 bg-[#0c121e]/80 p-6 backdrop-blur-2xl shadow-2xl">
                <RankingChart
                  ranking={ranking}
                  selectedKecamatan={selectedKecamatan}
                  onSelectKecamatan={(item) => {
                    setSelectedKecamatan(item);
                    handleTabChange("peta");
                  }}
                />
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-3xl border border-amber-500/20 bg-[#0c121a] p-8 text-center shadow-2xl">
                {/* Blurred preview background */}
                <div className="filter blur-md opacity-20 pointer-events-none select-none">
                  <RankingChart ranking={ranking} selectedKecamatan={null} onSelectKecamatan={() => {}} />
                </div>
                {/* Lock Card Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-black/60 backdrop-blur-md space-y-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-lg">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white">Ranking Kecamatan Terkunci</h3>
                  <p className="text-xs text-white/60 max-w-md leading-relaxed">
                    Lengkapi Profil Usaha Anda terlebih dahulu untuk membuka peringkat dan analisis potensi 15 kecamatan di Kota Makassar.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/profil-usaha")}
                    className="mt-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-[#04140e] hover:bg-emerald-400 transition-all cursor-pointer shadow-xl flex items-center gap-2"
                  >
                    <span>Lengkapi Profil Usaha</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 3: BANDINGKAN WILAYAH */}
          <section id="bandingkan" className="scroll-mt-24 space-y-4">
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
          <section id="tentang" className="scroll-mt-24 space-y-4">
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
          <section id="profil" className="scroll-mt-24 space-y-4 pb-12">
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
    </ProtectedShell>
  );
}
