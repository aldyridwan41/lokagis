"use client";

import { Check, ChevronDown, Loader2, Map, MapPin, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisResponsePayload, AsyncState } from "@/lib/types/analisis-pasar";
import { INDIKATOR_TETAP } from "@/lib/indicator-definitions";

interface Props {
  selectedKecamatan: string;
  onKecamatanChange: (val: string) => void;
  kecamatanList: string[];
  analysisState: AsyncState<AnalysisResponsePayload>;
  onRunAnalysis: () => void;
  onAskAI?: () => void;
}

export default function FilterAnalisisPotensiPasar({
  selectedKecamatan,
  onKecamatanChange,
  kecamatanList,
  analysisState,
  onRunAnalysis,
}: Props) {
  const isLoading = analysisState.status === "loading";
  const isReady = Boolean(selectedKecamatan) && !isLoading;

  return (
    <div className="relative p-5 lg:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
          <Map className="h-4 w-4 text-emerald-400" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-white/90">Pilih wilayah visualisasi</h3>
          <p className="mt-1 text-xs leading-5 text-white/45">
            Gunakan daftar atau klik kecamatan pada peta.
          </p>
        </div>
      </div>

      <div className="mb-5">
        <label htmlFor="kecamatan-analysis" className="mb-2 block text-xs font-medium text-white/64">
          Kecamatan
        </label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <select
            id="kecamatan-analysis"
            value={selectedKecamatan}
            onChange={(e) => onKecamatanChange(e.target.value)}
            className={cn(
              "w-full cursor-pointer appearance-none rounded-xl border py-3.5 pl-10 pr-9 text-sm outline-none transition-[border-color,box-shadow,background-color] duration-150",
              selectedKecamatan
                ? "border-emerald-500/35 bg-emerald-500/[0.07] text-white"
                : "border-white/12 bg-black/25 text-white/60 hover:border-white/22",
              "focus:border-emerald-500/55 focus:ring-2 focus:ring-emerald-500/15",
            )}
          >
            <option value="" className="bg-neutral-900 text-white/60">Pilih kecamatan</option>
            {kecamatanList.map((kecamatan) => (
              <option key={kecamatan} value={kecamatan} className="bg-neutral-900 text-white/70">
                {kecamatan}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
        </div>
      </div>

      <div className="mb-5 border-t border-white/8 pt-4">
        <p className="mb-2 text-xs font-medium text-white/62">Data yang divisualisasikan</p>
        <div>
          {INDIKATOR_TETAP.map((indicator) => (
            <div
              key={indicator.key}
              className="flex items-start gap-2.5 border-b border-white/6 py-2.5 last:border-b-0"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/12">
                <Check className="h-2.5 w-2.5 text-emerald-300" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/76">{indicator.label}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-white/38">{indicator.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className={cn(
          "mb-4 rounded-xl border px-3.5 py-3 text-xs leading-5",
          selectedKecamatan
            ? "border-emerald-500/22 bg-emerald-500/[0.08] text-emerald-200"
            : "border-white/8 bg-black/20 text-white/45",
        )}
        aria-live="polite"
      >
        {selectedKecamatan
          ? `${selectedKecamatan} siap divisualisasikan`
          : "Pilih satu kecamatan untuk melanjutkan"}
      </div>

      <button
        type="button"
        onClick={onRunAnalysis}
        disabled={!selectedKecamatan || isLoading}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-[transform,background-color,opacity] duration-150",
          isReady
            ? "cursor-pointer bg-emerald-400 text-emerald-950 hover:bg-emerald-300 active:scale-[0.97]"
            : "cursor-not-allowed border border-white/10 bg-white/[0.06] text-white/35",
        )}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyiapkan visualisasi...
          </>
        ) : (
          <>
            <TrendingUp className="h-4 w-4" />
            Tampilkan potensi pasar
          </>
        )}
      </button>

      {!isLoading && (
        <p className="mt-3 text-center text-[11px] leading-4 text-white/30">
          Visualisasi akan terbuka otomatis setelah data selesai diproses.
        </p>
      )}
    </div>
  );
}
