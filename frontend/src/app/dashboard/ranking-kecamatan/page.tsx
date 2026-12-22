"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Info,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import ProtectedShell, {
  useAuthUser,
} from "@/components/dashboard/protected-shell";
import AppSidebar from "@/components/dashboard/app-sidebar";
import RankingChart from "@/components/dashboard/ranking-chart";
import NavbarAIAgent from "@/components/dashboard/floating-ai-agent";

import {
  getKecamatanOptions,
  getMarketPotentialOverview,
  type KecamatanOption,
} from "@/lib/api/market-potential";
import type { OverviewResponsePayload } from "@/lib/types/analisis-pasar";
import { logout } from "@/lib/api/auth";
import {
  clearFocusSelection,
  resolveActiveFocus,
} from "@/lib/focus-wilayah";
import { useFocusSelection } from "@/lib/use-focus-selection";

export default function RankingKecamatanPage() {
  return (
    <ProtectedShell>
      <RankingKecamatanContent />
    </ProtectedShell>
  );
}

function RankingKecamatanContent() {
  const router = useRouter();
  const { user } = useAuthUser();
  const { selection, setSelection } = useFocusSelection();
  const [overview, setOverview] = useState<OverviewResponsePayload | null>(
    null,
  );
  const [options, setOptions] = useState<KecamatanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [overviewData, optionData] = await Promise.all([
        getMarketPotentialOverview(),
        getKecamatanOptions(),
      ]);
      setOverview(overviewData);
      setOptions(Array.isArray(optionData) ? optionData : []);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat ranking kecamatan.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void Promise.all([getMarketPotentialOverview(), getKecamatanOptions()])
      .then(([overviewData, optionData]) => {
        if (!active) return;
        setOverview(overviewData);
        setOptions(Array.isArray(optionData) ? optionData : []);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat ranking kecamatan.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    void loadData();
  };

  const ranking = useMemo(() => overview?.ranking ?? [], [overview]);
  const activeFocus = useMemo(
    () =>
      resolveActiveFocus(
        selection,
        user.businessProfile,
        options,
        ranking,
      ),
    [selection, user.businessProfile, options, ranking],
  );

  const handleSelectKecamatan = useCallback(
    (item: (typeof ranking)[number]) => {
      setSelection({ kind: "manual", id: item.id });
      router.push("/dashboard/peta");
    },
    [router, setSelection],
  );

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

  const dataValidated = overview?.validationStatus === "validated";

  return (
    <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white lg:flex-row">
      <AppSidebar
        activeTab="ranking"
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />

      <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8 space-y-8">
        <div className="sticky top-4 z-40 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#070b11]/90 px-4 py-4 shadow-2xl backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold text-white sm:text-lg">
                Ranking Kecamatan
              </h1>
              <p className="mt-0.5 text-xs text-white/55">
                Urutan kecamatan berdasarkan skor potensi pasar yang tersedia.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-semibold text-amber-200">
              Bukan rekomendasi lokasi terbaik
            </span>
            <NavbarAIAgent activeKecamatan={activeFocus?.item ?? null} />
          </div>
        </div>

        <section className="space-y-5">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-4 text-xs leading-relaxed text-amber-100/75">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-200">
                  Catatan akademik ranking
                </p>
                <p>
                  Urutan ini mengikuti skor AHP dari data yang tersedia dan
                  status akademiknya masih memerlukan persetujuan pembimbing.
                  Ranking bukan klaim lokasi terbaik, bukan jaminan keberhasilan
                  usaha, dan tidak dipengaruhi oleh preferensi profil pengguna.
                </p>
                <p className="text-amber-100/55">
                  Status validasi data:{" "}
                  <strong>
                    {dataValidated
                      ? "Tervalidasi"
                      : "Belum tervalidasi / metadata validasi belum tersedia"}
                  </strong>
                  .
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[280px] items-center justify-center rounded-3xl border border-white/10 bg-[#0c121e]/80 p-8">
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>Memuat ranking kecamatan...</span>
              </div>
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/10 p-8 text-center space-y-4">
              <p className="text-sm text-rose-100">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-[#04140e] transition-colors hover:bg-emerald-400 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <div className="w-full rounded-3xl border border-white/10 bg-[#0c121e]/80 p-4 shadow-2xl backdrop-blur-2xl sm:p-6">
              <RankingChart
                ranking={ranking}
                selectedKecamatan={activeFocus?.item ?? null}
                onSelectKecamatan={handleSelectKecamatan}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/peta"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Peta Potensi Pasar
            </Link>
            <p className="text-[11px] leading-5 text-white/45">
              Klik salah satu kecamatan untuk menjadikannya fokus manual dan
              membuka detailnya di peta.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
