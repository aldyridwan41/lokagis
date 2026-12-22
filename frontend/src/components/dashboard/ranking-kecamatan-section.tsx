"use client";

import { BarChart3, Info } from "lucide-react";
import RankingChart from "@/components/dashboard/ranking-chart";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";

interface RankingKecamatanSectionProps {
  ranking: KecamatanRankItem[];
  selectedKecamatan: KecamatanRankItem | null;
  dataValidated: boolean;
  onSelectKecamatan: (item: KecamatanRankItem) => void;
}

export default function RankingKecamatanSection({
  ranking,
  selectedKecamatan,
  dataValidated,
  onSelectKecamatan,
}: RankingKecamatanSectionProps) {
  return (
    <section id="ranking" className="scroll-mt-40 lg:scroll-mt-28 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Ranking Kecamatan
            </h2>
            <p className="text-xs text-white/60 mt-0.5">
              Urutan kecamatan berdasarkan skor potensi pasar yang tersedia.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-semibold text-amber-200">
          Bukan rekomendasi lokasi terbaik
        </span>
      </div>

      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-4 text-xs leading-relaxed text-amber-100/75">
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              Catatan akademik ranking
            </p>
            <p>
              Urutan ini mengikuti skor AHP dari data yang tersedia dan status
              akademiknya masih memerlukan persetujuan pembimbing. Ranking bukan
              klaim lokasi terbaik, bukan jaminan keberhasilan usaha, dan tidak
              dipengaruhi oleh preferensi profil pengguna.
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

      <div className="w-full rounded-3xl border border-white/10 bg-[#0c121e]/80 p-4 shadow-2xl backdrop-blur-2xl sm:p-6">
        <RankingChart
          ranking={ranking}
          selectedKecamatan={selectedKecamatan}
          onSelectKecamatan={onSelectKecamatan}
        />
      </div>

      <p className="text-[11px] leading-5 text-white/45">
        Klik salah satu kecamatan untuk menjadikannya fokus manual pada sesi
        eksplorasi ini, lalu peta dan detail kecamatan akan menampilkan wilayah
        tersebut.
      </p>
    </section>
  );
}
