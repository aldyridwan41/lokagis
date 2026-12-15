"use client";

import { useState } from "react";
import {
  MapPin,
  ChevronDown,
  ChevronUp,
  Users,
  Building2,
  Utensils,
  Navigation,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";

interface Props {
  ranking?: KecamatanRankItem[];
  selectedKecamatan?: KecamatanRankItem | null;
  onSelectKecamatan?: (item: KecamatanRankItem) => void;
  onSelectKelurahan?: (nama: string, kecamatan: string) => void;
}

export default function RankingChart({
  ranking = [],
  selectedKecamatan,
  onSelectKecamatan,
}: Props) {
  const [showAll, setShowAll] = useState(false);

  if (!ranking || ranking.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0a0f18] p-8 text-center">
        <p className="text-sm text-white/50">Memuat data peringkat kecamatan...</p>
      </div>
    );
  }

  const maxScore = ranking[0]?.skor || 100;
  const visibleRanking = showAll ? ranking : ranking.slice(0, 3);

  return (
    <div className="w-full space-y-4">
      {/* Header & Segment Toggle Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <h3 className="text-base font-bold text-white tracking-tight">Peringkat Potensi Pasar Kecamatan</h3>
          </div>
          <p className="text-xs text-white/50 mt-0.5">
            Diurutkan murni berdasarkan skor akhir potensi pasar AHP 4 indikator spasial (*Bukan klaim lokasi terbaik atau jaminan keberhasilan)
          </p>
        </div>

        {/* Top 3 / Full 15 Toggle Tabs */}
        <div className="inline-flex items-center rounded-xl border border-white/10 bg-black/40 p-1 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setShowAll(false)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
              !showAll
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                : "text-white/50 hover:text-white"
            )}
          >
            Top 3 Wilayah
          </button>
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
              showAll
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                : "text-white/50 hover:text-white"
            )}
          >
            Semua (15 Wilayah)
          </button>
        </div>
      </div>

      {/* Leaderboard Items */}
      <div className="space-y-3">
        {visibleRanking.map((item) => {
          const isSelected = selectedKecamatan?.id === item.id || selectedKecamatan?.nama === item.nama;
          const barWidth = Math.max((item.skor / maxScore) * 100, 6);

          return (
            <div
              key={item.id || item.nama}
              onClick={() => onSelectKecamatan?.(item)}
              className={cn(
                "group relative flex cursor-pointer flex-col sm:flex-row items-start sm:items-center justify-between rounded-2xl border p-5 transition-all duration-200 gap-4",
                isSelected
                  ? "border-emerald-500/50 bg-emerald-500/[0.08] shadow-[0_0_20px_rgba(16,185,129,0.12)]"
                  : "border-white/[0.08] bg-[#0a0f18] hover:border-white/20 hover:bg-[#0f1624]"
              )}
            >
              <div className="flex flex-1 items-start sm:items-center gap-4 min-w-0 w-full">
                {/* Rank Number Badge */}
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold border transition-all",
                    item.rank === 1
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      : item.rank === 2
                      ? "border-slate-300/40 bg-slate-300/10 text-slate-200"
                      : item.rank === 3
                      ? "border-amber-700/40 bg-amber-700/10 text-amber-400"
                      : "border-white/10 bg-white/5 text-white/50"
                  )}
                >
                  #{String(item.rank).padStart(2, "0")}
                </div>

                {/* Main Content */}
                <div className="flex-1 min-w-0 w-full space-y-2.5">
                  {/* Top Bar: Name & Score */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <h4 className="font-bold text-sm text-white truncate group-hover:text-emerald-300 transition-colors">
                        Kecamatan {item.nama}
                      </h4>
                      {/* Class Badge */}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border",
                          item.kelas === "tinggi"
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : item.kelas === "sedang"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            item.kelas === "tinggi"
                              ? "bg-emerald-400"
                              : item.kelas === "sedang"
                              ? "bg-amber-400"
                              : "bg-rose-400"
                          )}
                        />
                        <span>
                          {item.kelas === "tinggi"
                            ? "Potensi Tinggi"
                            : item.kelas === "sedang"
                            ? "Potensi Sedang"
                            : "Potensi Rendah"}
                        </span>
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-sm text-white">
                        {item.skor}
                      </span>
                      <span className="text-[11px] text-white/40"> / 100</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        item.kelas === "tinggi"
                          ? "bg-emerald-400"
                          : item.kelas === "sedang"
                          ? "bg-amber-400"
                          : "bg-rose-400"
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  {/* Indicators Grid Sesuai Satuan PRD */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-white/60">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3 w-3 text-emerald-400/80 shrink-0" />
                      <span>{item.ringkasanData.kepadatanPenduduk.toLocaleString("id-ID")} jiwa/km²</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3 w-3 text-emerald-400/80 shrink-0" />
                      <span>{item.ringkasanData.poi} titik/km²</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Utensils className="h-3 w-3 text-emerald-400/80 shrink-0" />
                      <span>{item.ringkasanData.jumlahUmkmKompetitor} titik/km²</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Navigation className="h-3 w-3 text-emerald-400/80 shrink-0" />
                      <span>{item.ringkasanData.aksesibilitas} km jalan/km²</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/80 transition-all group-hover:border-emerald-500/40 group-hover:bg-emerald-500/20 group-hover:text-emerald-300 flex items-center gap-1.5 cursor-pointer self-end sm:self-center"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <span>Lihat Peta</span>
                <ArrowRight className="h-3 w-3 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom Toggle Button */}
      {ranking.length > 3 && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white transition-all cursor-pointer shadow-sm"
          >
            {showAll ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Tampilkan Top 3 Saja</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Tampilkan {ranking.length - 3} Wilayah Lainnya</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
