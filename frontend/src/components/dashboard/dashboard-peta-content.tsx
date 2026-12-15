"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BarChart3, Bot, CheckCircle2, Map as MapIcon, MapPin } from "lucide-react";
import type {
  AnalysisRequestPayload,
  AnalysisResponsePayload,
  AsyncState,
} from "@/lib/types/analisis-pasar";
import type { UMKMFlatItem } from "@/lib/types/umkm";
import { INDIKATOR_TETAP } from "@/lib/indicator-definitions";
import { analisisPotensiPasar } from "@/lib/api/market-potential";
import { loadUMKMData } from "@/lib/map/load-umkm";
import FilterAnalisisPotensiPasar from "@/components/dashboard/filter-analisis-pasar";
import AiAgentPrototype from "@/components/dashboard/ai-agent-prototype";
import HasilAnalisisZone from "@/components/dashboard/hasil-analisis-zone";
import RankingChart from "@/components/dashboard/ranking-chart";
import type { KelurahanData2 } from "@/components/dashboard/potential-map-v2";

const PotentialMapV2 = dynamic(() => import("@/components/dashboard/potential-map-v2"), {
  ssr: false,
});

const BASEMAPS = [
  { label: "Standar", url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", key: "carto-positron" },
  { label: "OSM", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", key: "osm-standard" },
  { label: "Dark", url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", key: "carto-dark" },
  { label: "Satelit", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", key: "esri-satellite" },
];

const CARA_PAKAI = [
  { icon: MapPin, title: "Pilih kecamatan", desc: "Klik wilayah pada peta atau pilih dari daftar." },
  { icon: BarChart3, title: "Lihat indikator", desc: "Bandingkan kepadatan penduduk, UMKM kuliner, dan titik ramai." },
  { icon: Bot, title: "Baca potensi pasar", desc: "Pahami kelas potensi atau minta AI menjelaskannya." },
];

function scrollTo(id: string) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
}

export default function DashboardPetaContent() {
  const [basemapIdx, setBasemapIdx] = useState(0);
  const [showDensity, setShowDensity] = useState(false);
  const [showUMKM, setShowUMKM] = useState(false);
  const [umkmItems, setUmkmItems] = useState<UMKMFlatItem[]>([]);
  const [selectedKecamatan, setSelectedKecamatan] = useState("");
  const [kecamatanList, setKecamatanList] = useState<string[]>([]);
  const [analysisState, setAnalysisState] = useState<AsyncState<AnalysisResponsePayload>>({
    status: "idle",
  });

  useEffect(() => {
    loadUMKMData()
      .then((data) => {
        setUmkmItems(data.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/data/Kota-Makassar-KEL_DESA.geojson")
      .then((r) => r.json())
      .then((j) => {
        const kc = [...new Set(
          (j.features as Array<{ properties?: { kecamatan?: string } }>)
            .map((f) => f.properties?.kecamatan)
            .filter(Boolean),
        )] as string[];
        setKecamatanList(kc.sort());
      })
      .catch(() => {});
  }, []);

  const handleRunAnalysis = useCallback(async () => {
    if (!selectedKecamatan) return;

    setAnalysisState({ status: "loading" });

    const payload: AnalysisRequestPayload = {
      kecamatanId: selectedKecamatan,
      indicators: INDIKATOR_TETAP.map((i) => i.key),
    };

    try {
      const response = await analisisPotensiPasar(payload);
      setAnalysisState({ status: "success", data: response });
      setTimeout(() => scrollTo("hasil"), 120);
    } catch {
      setAnalysisState({ status: "error", error: "Analisis belum bisa dijalankan. Coba lagi." });
    }
  }, [selectedKecamatan]);

  const handleKecamatanChange = useCallback((value: string) => {
    setSelectedKecamatan(value);
    setAnalysisState({ status: "idle" });
  }, []);

  const handleMapSelection = useCallback((data: KelurahanData2 | null) => {
    setSelectedKecamatan(data?.nama ?? "");
    setAnalysisState({ status: "idle" });
  }, []);

  return (
    <div className="w-full min-w-0 max-w-[100vw] overflow-x-clip">
      <section className="box-border w-full max-w-6xl px-4 pb-8 pt-8 sm:mx-auto sm:px-6 md:pb-12 md:pt-10">
        <div className="grid w-full min-w-0 max-w-full gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="box-border w-full min-w-0 max-w-full overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.035] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:p-8">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <MapIcon className="h-3.5 w-3.5" />
              <span>Visualisasi Potensi Pasar UMKM Kuliner</span>
            </div>

            <h1 className="max-w-3xl break-words text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-white md:text-[44px]">
              Lihat potensi pasar UMKM kuliner di setiap kecamatan.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6 text-white/62 md:text-base">
              Jelajahi kepadatan penduduk, persebaran UMKM, dan titik ramai di Kota Makassar melalui peta interaktif.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => scrollTo("peta")}
                className="box-border inline-flex w-full max-w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-emerald-950 transition-[transform,background-color] duration-150 hover:bg-emerald-300 active:scale-[0.97] sm:w-auto"
              >
                Jelajahi peta
              </button>
              <button
                type="button"
                onClick={() => scrollTo("hasil")}
                className="box-border inline-flex w-full max-w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-white/76 transition-[transform,background-color,border-color] duration-150 hover:border-white/20 hover:bg-white/[0.06] active:scale-[0.97] sm:w-auto"
              >
                Cara membaca visualisasi
              </button>
            </div>
          </div>

          <div className="box-border w-full min-w-0 max-w-full overflow-hidden rounded-[28px] border border-emerald-500/18 bg-emerald-500/[0.075] p-6 md:p-7">
            <h2 className="text-base font-semibold text-white">Tiga langkah sederhana</h2>
            <p className="mt-1 text-sm leading-6 text-white/50">Dari data wilayah menuju visualisasi yang mudah dipahami.</p>

            <div className="mt-5">
              {CARA_PAKAI.map((step, index) => (
                <div
                  key={step.title}
                  className="flex items-start gap-3 border-t border-emerald-200/10 py-4 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300">
                    <step.icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">
                      <span className="mr-2 text-xs tabular-nums text-emerald-300/70">{index + 1}</span>
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm leading-5 text-white/52">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="peta" className="box-border w-full max-w-full scroll-mt-6 px-4 py-10 sm:px-6 md:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 max-w-2xl">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-white md:text-3xl">
              Jelajahi potensi pasar per kecamatan
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/52 md:text-base">
              Pilih kecamatan untuk menampilkan data pembentuk potensi pasar UMKM kuliner secara spasial.
            </p>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.025] shadow-[0_24px_80px_rgba(0,0,0,0.2)]">
            <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="border-b border-white/8 lg:order-2 lg:border-b-0 lg:border-l">
                <FilterAnalisisPotensiPasar
                  selectedKecamatan={selectedKecamatan}
                  onKecamatanChange={handleKecamatanChange}
                  kecamatanList={kecamatanList}
                  analysisState={analysisState}
                  onRunAnalysis={handleRunAnalysis}
                />
              </div>

              <div className="min-w-0 lg:order-1">
                <div className="flex flex-col gap-3 border-b border-white/8 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {selectedKecamatan ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <MapPin className="h-4 w-4 shrink-0 text-white/38" />
                    )}
                    <p className="truncate text-sm text-white/68" aria-live="polite">
                      {selectedKecamatan
                        ? `Kecamatan ${selectedKecamatan} dipilih`
                        : "Belum ada kecamatan yang dipilih"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="hidden text-xs text-white/38 sm:block">Klik area peta untuk memilih</p>
                    <button
                      type="button"
                      onClick={() => scrollTo("ai-agent-preview")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/18 bg-emerald-400/[0.06] px-3 py-1.5 text-[11px] font-medium text-emerald-200/80 transition-[transform,background-color,border-color] duration-150 hover:border-emerald-300/30 hover:bg-emerald-400/10 active:scale-[0.97]"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      Coba Loka AI
                    </button>
                  </div>
                </div>

                <div className="p-2">
                  <div className="overflow-hidden rounded-[20px]">
                    <PotentialMapV2
                      tileUrl={BASEMAPS[basemapIdx]?.url}
                      tileKey={BASEMAPS[basemapIdx]?.key}
                      basemapIdx={basemapIdx}
                      onBasemapChange={setBasemapIdx}
                      showDensity={showDensity}
                      onToggleDensity={() => setShowDensity((current) => !current)}
                      showUMKM={showUMKM}
                      onToggleUMKM={() => setShowUMKM((current) => !current)}
                      umkmItems={umkmItems}
                      onKelurahanSelect={handleMapSelection}
                      onRequestScrollToAnalysis={() => void handleRunAnalysis()}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <AiAgentPrototype selectedKecamatan={selectedKecamatan} />
        </div>
      </section>

      <HasilAnalisisZone analysisState={analysisState} selectedKecamatan={selectedKecamatan} />

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <RankingChart />
        </div>
      </section>
    </div>
  );
}
