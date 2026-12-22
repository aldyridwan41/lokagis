"use client";

import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";
import { cn } from "@/lib/utils";
import {
  MapPin,
  PieChart,
  Users,
  Store,
  Compass,
  Navigation,
  X,
} from "lucide-react";

interface KecamatanDetailPanelProps {
  kecamatan: KecamatanRankItem | null;
  onClose?: () => void;
}

function formatValue(val: number | undefined | null, unit: string) {
  if (val === undefined || val === null || isNaN(val)) {
    return { text: "Data belum tersedia", available: false, raw: 0 };
  }
  return {
    text: `${val.toLocaleString("id-ID")} ${unit}`,
    available: true,
    raw: val,
  };
}

export function KecamatanDetailPanel({
  kecamatan,
  onClose,
}: KecamatanDetailPanelProps) {
  if (!kecamatan) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#070c14]/95 p-6 backdrop-blur-2xl shadow-2xl text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <MapPin className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">Detail Wilayah Kecamatan</h3>
          <p className="text-xs text-white/50 mt-1 leading-relaxed">
            Klik salah satu polygon kecamatan pada peta interaktif untuk melihat
            skor potensi pasar dan 4 indikator utama.
          </p>
        </div>
      </div>
    );
  }

  const kepPenduduk = formatValue(
    kecamatan.ringkasanData?.kepadatanPenduduk,
    "jiwa/km²",
  );
  const poi = formatValue(kecamatan.ringkasanData?.poi, "titik/km²");
  const umkmKuliner = formatValue(
    kecamatan.ringkasanData?.jumlahUmkmKompetitor,
    "titik/km²",
  );
  const aksesibilitas = formatValue(
    kecamatan.ringkasanData?.aksesibilitas,
    "km jalan/km²",
  );

  const kelasBadgeColor =
    kecamatan.kelas === "tinggi"
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : kecamatan.kelas === "sedang"
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-red-500/15 text-red-300 border-red-500/30";

  return (
    <div className="rounded-3xl border border-white/10 bg-[#070c14]/95 p-5 sm:p-6 backdrop-blur-2xl shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-extrabold text-emerald-400 border border-emerald-500/30">
              Rank #{kecamatan.rank} dari 15
            </span>
            <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-white/50 border border-white/5">
              Kota Makassar
            </span>
          </div>
          <h3 className="text-xl font-extrabold text-white tracking-tight">
            Kecamatan {kecamatan.nama}
          </h3>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/5 p-1.5 text-white/60 hover:bg-white/15 hover:text-white transition-all cursor-pointer"
            title="Tutup Detail"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/5 bg-[#0f172a]/60 p-4">
          <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">
            Skor Potensi Pasar
          </p>
          <div className="flex items-baseline gap-1 mt-1.5">
            <span className="text-3xl font-black text-white tracking-tight">
              {kecamatan.skor}
            </span>
            <span className="text-xs font-bold text-white/30">/ 100</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#0f172a]/60 p-4 flex flex-col justify-between">
          <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">
            Kelas Potensi
          </p>
          <div className="mt-1.5">
            <span
              className={cn(
                "inline-block rounded-xl px-3 py-1 text-xs font-extrabold uppercase tracking-wider border",
                kelasBadgeColor,
              )}
            >
              {kecamatan.kelas}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-white/80 uppercase tracking-wider">
            4 Indikator Spasial
          </h4>
          <span className="text-[10px] text-white/40 font-medium">
            Equal Interval Analysis
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-emerald-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Users className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="text-[11px] font-semibold">
                Kepadatan Penduduk
              </span>
            </div>
            <p
              className={cn(
                "text-xs font-bold pt-0.5",
                kepPenduduk.available
                  ? "text-white"
                  : "text-white/40 italic font-normal",
              )}
            >
              {kepPenduduk.text}
            </p>
          </div>

          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-blue-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Compass className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              <span className="text-[11px] font-semibold">Kepadatan POI</span>
            </div>
            <p
              className={cn(
                "text-xs font-bold pt-0.5",
                poi.available
                  ? "text-blue-400"
                  : "text-white/40 italic font-normal",
              )}
            >
              {poi.text}
            </p>
          </div>

          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-amber-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Store className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px] font-semibold">
                Usaha Kuliner Sejenis
              </span>
            </div>
            <p
              className={cn(
                "text-xs font-bold pt-0.5",
                umkmKuliner.available
                  ? "text-amber-400"
                  : "text-white/40 italic font-normal",
              )}
            >
              {umkmKuliner.text}
            </p>
          </div>

          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-purple-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Navigation className="h-3.5 w-3.5 text-purple-400 shrink-0" />
              <span className="text-[11px] font-semibold">
                Aksesibilitas Wilayah
              </span>
            </div>
            <p
              className={cn(
                "text-xs font-bold pt-0.5",
                aksesibilitas.available
                  ? "text-purple-400"
                  : "text-white/40 italic font-normal",
              )}
            >
              {aksesibilitas.text}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 text-[11px] leading-relaxed text-white/65">
        Gunakan tombol <strong className="text-emerald-300">Tanya AI</strong> di
        kanan atas halaman untuk bertanya tentang data Kecamatan{" "}
        {kecamatan.nama}.
      </div>

      <div className="rounded-2xl border border-white/5 bg-[#0f172a]/50 p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-emerald-400" />
            <h4 className="text-xs font-extrabold text-white/90 uppercase tracking-wider">
              Bobot AHP 4 Indikator
            </h4>
          </div>
          <span className="text-[10px] text-amber-400/90 font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
            Status Pembobotan
          </span>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-amber-200/90 leading-relaxed font-medium">
          ℹ️ <strong>Bobot AHP menunggu hasil penilaian pakar.</strong> Seluruh
          halaman platform menggunakan satu sumber bobot terpadu setelah
          penilaian 3 pakar selesai.
        </div>
      </div>
    </div>
  );
}
