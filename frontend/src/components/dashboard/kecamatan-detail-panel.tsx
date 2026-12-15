"use client";

import React, { useState, useEffect } from "react";
import { KecamatanRankItem, IndicatorKey } from "@/lib/types/analisis-pasar";
import { cn } from "@/lib/utils";
import {
  MapPin,
  PieChart,
  Users,
  Store,
  Compass,
  Navigation,
  X,
  Bot,
  Sparkles,
  Send,
  Database,
  MessageSquare,
} from "lucide-react";
import { jelaskanDenganAI } from "@/lib/api/market-potential";
import { toast } from "sonner";

interface KecamatanDetailPanelProps {
  kecamatan: KecamatanRankItem | null;
  onClose?: () => void;
}

function formatValue(val: number | undefined | null, unit: string) {
  if (val === undefined || val === null || isNaN(val)) {
    return { text: "Data belum tersedia", available: false, raw: 0 };
  }
  return { text: `${val.toLocaleString("id-ID")} ${unit}`, available: true, raw: val };
}

// Filter kata kunci khusus data Web GIS
const GIS_KEYWORDS = [
  "penduduk", "jiwa", "kepadatan",
  "poi", "keramaian", "titik",
  "umkm", "kuliner", "pesaing", "kompetitor", "usaha",
  "akses", "aksesibilitas", "jalan",
  "skor", "ahp", "kelas", "potensi", "rank", "peringkat", "urutan",
  "luas", "km2", "wilayah", "kecamatan", "makassar", "indikator", "data"
];

function isGisRelatedQuestion(question: string): boolean {
  const q = question.toLowerCase().trim();
  if (!q) return false;
  return GIS_KEYWORDS.some((kw) => q.includes(kw));
}

export function KecamatanDetailPanel({ kecamatan, onClose }: KecamatanDetailPanelProps) {
  const [userQuestion, setUserQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Inisialisasi awal AI Agent secara otomatis saat kecamatan dipilih (tanpa perlu dipencet)
  useEffect(() => {
    if (kecamatan) {
      const kep = formatValue(kecamatan.ringkasanData?.kepadatanPenduduk, "jiwa/km²");
      const p = formatValue(kecamatan.ringkasanData?.poi, "titik/km²");
      const umkm = formatValue(kecamatan.ringkasanData?.jumlahUmkmKompetitor, "titik/km²");
      const aks = formatValue(kecamatan.ringkasanData?.aksesibilitas, "km jalan/km²");

      setAiResponse(
        `Halo! Saya AI Agent Analisis Spasial Web GIS.\n` +
        `Konteks data 4 indikator untuk Kecamatan ${kecamatan.nama} (Skor: ${kecamatan.skor}/100 • Rank #${kecamatan.rank}) telah aktif:\n` +
        `• Kepadatan Penduduk: ${kep.text}\n` +
        `• POI Keramaian: ${p.text}\n` +
        `• Pesaing Kuliner: ${umkm.text}\n` +
        `• Indeks Aksesibilitas: ${aks.text}\n\n` +
        `Silakan pilih pertanyaan cepat di bawah atau ketik pertanyaan spesifik seputar indikator wilayah ini.`
      );
      setUserQuestion("");
    }
  }, [kecamatan?.id, kecamatan?.nama, kecamatan?.skor, kecamatan?.rank]);

  if (!kecamatan) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#070c14]/95 p-6 backdrop-blur-2xl shadow-2xl text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <MapPin className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white">Detail Wilayah Kecamatan</h3>
          <p className="text-xs text-white/50 mt-1 leading-relaxed">
            Klik salah satu polygon kecamatan pada peta interaktif untuk melihat skor potensi pasar, 4 indikator utama, dan analisis AI Agent.
          </p>
        </div>
      </div>
    );
  }

  const kepPenduduk = formatValue(kecamatan.ringkasanData?.kepadatanPenduduk, "jiwa/km²");
  const poi = formatValue(kecamatan.ringkasanData?.poi, "titik/km²");
  const umkmKuliner = formatValue(kecamatan.ringkasanData?.jumlahUmkmKompetitor, "titik/km²");
  const aksesibilitas = formatValue(kecamatan.ringkasanData?.aksesibilitas, "km jalan/km²");

  const kelasBadgeColor =
    kecamatan.kelas === "tinggi"
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : kecamatan.kelas === "sedang"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
      : "bg-red-500/15 text-red-300 border-red-500/30";

  // Fungsi pengajuan pertanyaan ke AI Agent
  const handleAskAI = async (queryText?: string) => {
    const q = queryText || userQuestion;
    if (!q.trim()) {
      toast.warning("Ketik pertanyaan Anda terlebih dahulu.");
      return;
    }

    setIsAiLoading(true);

    // Rule Ketat PRD: Jika pertanyaan di luar cakupan data Web GIS
    if (!isGisRelatedQuestion(q)) {
      setTimeout(() => {
        setAiResponse("Informasi tersebut belum tersedia dalam data Web GIS.");
        setIsAiLoading(false);
      }, 300);
      return;
    }

    try {
      const payload = {
        kecamatan: { id: kecamatan.id, nama: kecamatan.nama },
        pertanyaan: q,
        indicators: ["kepadatan_penduduk", "jumlah_umkm_kompetitor", "poi", "aksesibilitas"] as IndicatorKey[],
        ringkasanData: kecamatan.ringkasanData,
        result: {
          potentialClass: kecamatan.kelas,
          score: kecamatan.skor,
          rank: kecamatan.rank,
          insight: `Kecamatan ${kecamatan.nama} memiliki skor AHP ${kecamatan.skor}/100 (Rank #${kecamatan.rank}) dengan kelas potensi ${kecamatan.kelas.toUpperCase()}.`,
        },
      };

      const res = await jelaskanDenganAI(payload);
      if (res && res.penjelasan) {
        setAiResponse(res.penjelasan);
      } else {
        setAiResponse(
          `Berdasarkan data Web GIS untuk Kecamatan ${kecamatan.nama} (Rank #${kecamatan.rank}):\n` +
          `• Kepadatan Penduduk: ${kepPenduduk.text}\n` +
          `• Titik Keramaian (POI): ${poi.text}\n` +
          `• Usaha Kuliner Sejenis: ${umkmKuliner.text}\n` +
          `• Aksesibilitas Wilayah: ${aksesibilitas.text}\n` +
          `• Total Skor Potensi AHP: ${kecamatan.skor}/100 (Kelas ${kecamatan.kelas.toUpperCase()}).`
        );
      }
    } catch {
      setAiResponse(
        `Berdasarkan data Web GIS Kecamatan ${kecamatan.nama} (Rank #${kecamatan.rank}):\n` +
        `• Kepadatan Penduduk: ${kepPenduduk.text}\n` +
        `• POI Keramaian: ${poi.text}\n` +
        `• UMKM Kuliner: ${umkmKuliner.text}\n` +
        `• Indeks Aksesibilitas: ${aksesibilitas.text}\n` +
        `• Skor Potensi AHP: ${kecamatan.skor}/100 (Kelas ${kecamatan.kelas.toUpperCase()}).`
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-[#070c14]/95 p-5 sm:p-6 backdrop-blur-2xl shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
      {/* Header Panel */}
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

      {/* Primary Metrics: Skor & Kelas Potensi */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/5 bg-[#0f172a]/60 p-4">
          <p className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">
            Skor Potensi Pasar
          </p>
          <div className="flex items-baseline gap-1 mt-1.5">
            <span className="text-3xl font-black text-white tracking-tight">{kecamatan.skor}</span>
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
                kelasBadgeColor
              )}
            >
              {kecamatan.kelas}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Indikator Wilayah - Clean Accent Lines */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-white/80 uppercase tracking-wider">
            4 Indikator Spasial
          </h4>
          <span className="text-[10px] text-white/40 font-medium">Equal Interval Analysis</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Kepadatan Penduduk */}
          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-emerald-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Users className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="text-[11px] font-semibold">Kepadatan Penduduk</span>
            </div>
            <p className={cn("text-xs font-bold pt-0.5", kepPenduduk.available ? "text-white" : "text-white/40 italic font-normal")}>
              {kepPenduduk.text}
            </p>
          </div>

          {/* 2. Kepadatan POI */}
          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-blue-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Compass className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              <span className="text-[11px] font-semibold">Kepadatan POI</span>
            </div>
            <p className={cn("text-xs font-bold pt-0.5", poi.available ? "text-blue-400" : "text-white/40 italic font-normal")}>
              {poi.text}
            </p>
          </div>

          {/* 3. Kepadatan Usaha Kuliner Sejenis */}
          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-amber-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Store className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="text-[11px] font-semibold">Usaha Kuliner Sejenis</span>
            </div>
            <p className={cn("text-xs font-bold pt-0.5", umkmKuliner.available ? "text-amber-400" : "text-white/40 italic font-normal")}>
              {umkmKuliner.text}
            </p>
          </div>

          {/* 4. Aksesibilitas Wilayah */}
          <div className="rounded-2xl border-y border-r border-white/5 border-l-3 border-l-purple-500 bg-[#0f172a]/50 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-white/60">
              <Navigation className="h-3.5 w-3.5 text-purple-400 shrink-0" />
              <span className="text-[11px] font-semibold">Aksesibilitas Wilayah</span>
            </div>
            <p className={cn("text-xs font-bold pt-0.5", aksesibilitas.available ? "text-purple-400" : "text-white/40 italic font-normal")}>
              {aksesibilitas.text}
            </p>
          </div>
        </div>
      </div>

      {/* PANEL AI AGENT SPASIAL — AUTOMATICALLY EMBEDDED & ALWAYS VISIBLE */}
      <div className="rounded-2xl border border-emerald-500/30 bg-[#040910] p-4 space-y-3.5 shadow-2xl">
        {/* AI Header Bar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>AI Agent Indikator Spasial</span>
                <Sparkles className="h-3 w-3 text-emerald-400" />
              </h4>
              <p className="text-[10px] text-white/50">Menganalisis murni data Web GIS Kecamatan {kecamatan.nama}</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[9px] font-extrabold text-emerald-400 border border-emerald-500/20">
            Konteks Aktif
          </span>
        </div>

        {/* Konteks Data yang Diterima AI */}
        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3 space-y-1.5 text-[10px]">
          <p className="font-bold text-emerald-400 flex items-center gap-1">
            <Database className="h-3 w-3" />
            <span>Konteks Data Web GIS Diterima AI:</span>
          </p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-white/70">
            <span>• Kecamatan: <strong>{kecamatan.nama}</strong></span>
            <span>• Total Skor: <strong>{kecamatan.skor}/100</strong></span>
            <span>• Penduduk: <strong>{kepPenduduk.text}</strong></span>
            <span>• POI Keramaian: <strong>{poi.text}</strong></span>
            <span>• Pesaing Kuliner: <strong>{umkmKuliner.text}</strong></span>
            <span>• Aksesibilitas: <strong>{aksesibilitas.text}</strong></span>
          </div>
        </div>

        {/* AI Response Display Box */}
        {aiResponse && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 space-y-1.5 animate-in fade-in duration-200">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
              <MessageSquare className="h-3 w-3 text-emerald-400" />
              <span>Analisis AI Agent:</span>
            </p>
            <div className="text-xs text-white/90 leading-relaxed whitespace-pre-line font-medium">
              {aiResponse}
            </div>
          </div>
        )}

        {/* Pertanyaan Cepat (Quick Prompt Chips) */}
        <div className="space-y-1.5 pt-1">
          <p className="text-[10px] font-semibold text-white/50">Pertanyaan Cepat Spasial:</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                const q = `Berapa nilai Kepadatan Penduduk & POI di Kecamatan ${kecamatan.nama}?`;
                setUserQuestion(q);
                void handleAskAI(q);
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/20 transition-all cursor-pointer text-left"
            >
              📊 Kepadatan Penduduk & POI
            </button>
            <button
              type="button"
              onClick={() => {
                const q = `Berapa jumlah UMKM Kuliner & Aksesibilitas di Kecamatan ${kecamatan.nama}?`;
                setUserQuestion(q);
                void handleAskAI(q);
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-amber-300 hover:bg-amber-500/20 transition-all cursor-pointer text-left"
            >
              🍜 Pesaing Kuliner & Akses Jalan
            </button>
            <button
              type="button"
              onClick={() => {
                const q = `Berapa skor AHP dan peringkat Kecamatan ${kecamatan.nama}?`;
                setUserQuestion(q);
                void handleAskAI(q);
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-blue-300 hover:bg-blue-500/20 transition-all cursor-pointer text-left"
            >
              🏆 Peringkat & Skor AHP
            </button>
          </div>
        </div>

        {/* Input Form Pertanyaan User */}
        <div className="space-y-2 pt-1">
          <div className="flex gap-2">
            <input
              type="text"
              value={userQuestion}
              onChange={(e) => setUserQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAskAI();
                }
              }}
              placeholder="Ketik pertanyaan seputar 4 indikator Web GIS..."
              className="flex-1 rounded-xl border border-white/15 bg-[#02060b] px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={isAiLoading}
              onClick={() => void handleAskAI()}
              className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#03140e] hover:bg-emerald-400 transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center shrink-0"
            >
              {isAiLoading ? (
                <div className="h-3.5 w-3.5 border-2 border-[#03140e] border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Kontribusi Indikator AHP */}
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
          ℹ️ <strong>Bobot AHP menunggu hasil penilaian pakar.</strong> Seluruh halaman platform menggunakan satu sumber bobot terpadu setelah penilaian 3 pakar selesai.
        </div>
      </div>
    </div>
  );
}
