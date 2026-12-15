"use client";

import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RingkasanDataWilayah, WeightedOverlayResult } from "@/lib/types/analisis-pasar";
import { LABEL_KELAS } from "./legenda-peta";

interface Props {
  result: WeightedOverlayResult;
  ringkasanData: RingkasanDataWilayah;
  onJelaskanDenganAI: () => void;
}

export default function InsightWilayahPanel({
  result,
  ringkasanData,
  onJelaskanDenganAI,
}: Props) {
  return (
    <div className="relative rounded-[28px] border border-emerald-500/10 bg-emerald-500/[0.03] p-5 md:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.05)]">
      <div className="mb-4 flex items-center gap-3">
        <div
          className={cn(
            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
            result.potentialClass === "tinggi"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              : result.potentialClass === "sedang"
                ? "border-yellow-500/20 bg-yellow-500/10 text-yellow-300"
                : "border-red-500/20 bg-red-500/10 text-red-300",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              result.potentialClass === "tinggi"
                ? "bg-emerald-400"
                : result.potentialClass === "sedang"
                  ? "bg-yellow-400"
                  : "bg-red-400",
            )}
          />
          {LABEL_KELAS[result.potentialClass]}
        </div>

        <span className="text-[13px] font-semibold text-white/70">
          Skor {result.score}
          <span className="text-[11px] font-normal text-white/40">/100</span>
        </span>
      </div>

      <div className="mb-4 rounded-2xl border border-white/8 bg-black/20 p-4">
        <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">Kesimpulan singkat</p>
        <p className="mt-2 text-sm leading-relaxed text-white/75">{result.insight}</p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/[0.04] p-3 text-center">
          <div className="mb-[3px] text-[10px] text-white/40">Kepadatan</div>
          <div className="text-[13px] font-semibold text-white/80">
            {ringkasanData.kepadatanPenduduk.toLocaleString("id-ID")}
            <span className="text-[9px] font-normal text-white/30">/km²</span>
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-3 text-center">
          <div className="mb-[3px] text-[10px] text-white/40">UMKM Kuliner</div>
          <div className="text-[13px] font-semibold text-white/80">
            {ringkasanData.jumlahUmkmKompetitor}
          </div>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-3 text-center">
          <div className="mb-[3px] text-[10px] text-white/40">Titik Ramai</div>
          <div className="text-[13px] font-semibold text-white/80">{ringkasanData.poi}</div>
        </div>
      </div>

      <div className="border-t border-white/5 pt-3">
        <p className="mb-2 text-[10px] text-white/35">Masih bingung dengan hasil ini?</p>
        <button
          onClick={onJelaskanDenganAI}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-emerald-500/20 px-4 py-3 text-xs font-medium text-emerald-400 transition-all hover:bg-emerald-500/10 hover:text-emerald-300"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Jelaskan dengan AI
        </button>
      </div>
    </div>
  );
}
