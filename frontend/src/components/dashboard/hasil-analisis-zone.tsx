"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  FileText,
  Lightbulb,
  Loader2,
  MapPin,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { INDIKATOR_TETAP } from "@/lib/indicator-definitions";
import { jelaskanDenganAI } from "@/lib/api/market-potential";
import type {
  AnalysisContextForAI,
  AnalysisResponsePayload,
  AsyncState,
} from "@/lib/types/analisis-pasar";
import { LABEL_KELAS } from "./legenda-peta";

interface Props {
  analysisState: AsyncState<AnalysisResponsePayload>;
  selectedKecamatan: string;
}

const KELAS_STYLE: Record<string, { chip: string; dot: string; text: string }> = {
  tinggi: {
    chip: "border-emerald-500/20 bg-emerald-500/10",
    dot: "bg-emerald-400",
    text: "text-emerald-300",
  },
  sedang: {
    chip: "border-yellow-500/20 bg-yellow-500/10",
    dot: "bg-yellow-400",
    text: "text-yellow-300",
  },
  rendah: {
    chip: "border-red-500/20 bg-red-500/10",
    dot: "bg-red-400",
    text: "text-red-300",
  },
};

const QUICK_QUESTIONS = [
  "Kenapa hasilnya seperti ini?",
  "Apa arti kelas potensi ini?",
  "Bagian mana yang paling berpengaruh?",
];

export default function HasilAnalisisZone({ analysisState, selectedKecamatan }: Props) {
  return (
    <section id="hasil" className="scroll-mt-6 px-4 py-16 sm:px-6 md:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="mb-1 text-[10px] uppercase tracking-wider text-white/30">Visualisasi Potensi Pasar</p>
          <h2 className="text-xl font-light tracking-tight text-white md:text-2xl">
            Baca potensi <span className="text-emerald-300/90">wilayah</span>
          </h2>
        </div>

        {analysisState.status === "idle" && <IdleState selectedKecamatan={selectedKecamatan} />}
        {analysisState.status === "loading" && <LoadingState selectedKecamatan={selectedKecamatan} />}
        {analysisState.status === "error" && <ErrorState message={analysisState.error} />}
        {analysisState.status === "success" && (
          <SuccessState data={analysisState.data} selectedKecamatan={selectedKecamatan} />
        )}
      </div>
    </section>
  );
}

function IdleState({ selectedKecamatan }: { selectedKecamatan: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <MapPin className="h-5 w-5 text-white/30" />
      </div>
      <p className="mx-auto max-w-md text-sm leading-relaxed text-white/55">
        {selectedKecamatan
          ? `Kecamatan ${selectedKecamatan} sudah dipilih. Sekarang tekan tombol analisis untuk melihat hasilnya.`
          : "Pilih kecamatan dulu, lalu sistem akan menampilkan hasil potensi pasarnya di sini."}
      </p>
    </div>
  );
}

function LoadingState({ selectedKecamatan }: { selectedKecamatan: string }) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 md:p-7">
      <div className="mb-5 flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
        <p className="text-sm text-white/60">
          Sedang membaca data wilayah
          {selectedKecamatan ? `: ${selectedKecamatan}` : ""}...
        </p>
      </div>

      <div className="space-y-3">
        {INDIKATOR_TETAP.map((indicator) => (
          <div key={indicator.key}>
            <p className="mb-1.5 text-[12px] text-white/50">{indicator.label}</p>
            <div className="h-2 overflow-hidden rounded-full bg-white/5">
              <div className="h-full w-full animate-pulse rounded-full bg-gradient-to-r from-emerald-500/10 via-emerald-400/50 to-emerald-500/10" />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-white/30">
        Tunggu sebentar. Sistem sedang menghitung hasil potensi pasar.
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[28px] border border-amber-500/15 bg-amber-500/[0.05] p-6">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300/80" />
      <div>
        <p className="text-sm leading-relaxed text-amber-200/90">{message}</p>
        <p className="mt-1 text-[11px] text-white/40">Coba pilih kecamatan lagi lalu jalankan analisis ulang.</p>
      </div>
    </div>
  );
}

function SuccessState({
  data,
  selectedKecamatan,
}: {
  data: AnalysisResponsePayload;
  selectedKecamatan: string;
}) {
  const reduce = useReducedMotion();
  const { result, ringkasanData } = data;
  const style = KELAS_STYLE[result.potentialClass] ?? KELAS_STYLE.sedang;
  const namaKec = selectedKecamatan || "wilayah ini";
  const aiContext: AnalysisContextForAI = {
    kecamatan: selectedKecamatan ? { id: selectedKecamatan, nama: selectedKecamatan } : null,
    indicators: INDIKATOR_TETAP.map((indicator) => indicator.key),
    ringkasanData,
    result,
  };

  return (
    <motion.div
      initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]"
    >
      <div className="space-y-6">
        <div className="rounded-[28px] border border-emerald-500/20 bg-emerald-500/[0.04] p-6">
          <div className="mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4 text-emerald-400" />
            <p className="text-[13px] font-medium text-white/85">Ringkasan cepat</p>
          </div>

          <h3 className="text-2xl font-light text-white md:text-3xl">
            Kecamatan {namaKec} punya potensi{" "}
            <span className={style.text}>{LABEL_KELAS[result.potentialClass]}</span>
          </h3>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <InfoCard label="Skor" value={String(result.score)} />
            <InfoCard label="Kelas" value={LABEL_KELAS[result.potentialClass]} highlight={style.text} />
            <InfoCard label="Status" value="Analisis selesai" />
          </div>
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-300" />
            <p className="text-[13px] font-medium text-white/85">Yang bisa dipahami</p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
            <p className="text-sm leading-relaxed text-white/75">{result.insight}</p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MiniStat
              label="Kepadatan"
              value={ringkasanData.kepadatanPenduduk.toLocaleString("id-ID")}
              unit="/km²"
            />
            <MiniStat
              label="UMKM Sejenis"
              value={ringkasanData.jumlahUmkmKompetitor.toLocaleString("id-ID")}
            />
            <MiniStat label="Titik Ramai" value={ringkasanData.poi.toLocaleString("id-ID")} />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-300" />
            <p className="text-[13px] font-medium text-white/85">Arti hasil ini</p>
          </div>

          <div className={cn("rounded-2xl border p-4", style.chip)}>
            <div className="flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", style.dot)} />
              <p className={cn("text-lg font-semibold", style.text)}>
                Potensi {LABEL_KELAS[result.potentialClass]}
              </p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              {result.potentialClass === "tinggi" &&
                "Wilayah ini terlihat cukup kuat untuk dibaca sebagai peluang pasar yang baik."}
              {result.potentialClass === "sedang" &&
                "Wilayah ini punya peluang, tetapi tetap perlu pertimbangan sebelum mengambil keputusan usaha."}
              {result.potentialClass === "rendah" &&
                "Wilayah ini perlu dibaca lebih hati-hati karena dukungan pasarnya belum sekuat wilayah lain."}
            </p>
          </div>
        </div>

        <AiHelper namaKec={namaKec} context={aiContext} />
      </div>
    </motion.div>
  );
}

function AiHelper({ namaKec, context }: { namaKec: string; context: AnalysisContextForAI }) {
  const [question, setQuestion] = useState("");
  const [aiState, setAiState] = useState<AsyncState<{ penjelasan: string }>>({ status: "idle" });

  const askAi = useCallback(
    async (value: string) => {
      if (!value.trim()) return;

      setQuestion(value);
      setAiState({ status: "loading" });

      try {
        const response = await jelaskanDenganAI(context);
        setAiState({ status: "success", data: response });
      } catch {
        setAiState({
          status: "error",
          error: "AI belum bisa menjelaskan sekarang. Coba lagi sebentar lagi.",
        });
      }
    },
    [context],
  );

  return (
    <div className="rounded-[28px] border border-emerald-500/20 bg-emerald-500/[0.03] p-6">
      <div className="mb-4 flex items-center gap-2">
        <Bot className="h-4 w-4 text-emerald-300" />
        <p className="text-[13px] font-medium text-white/85">Bantuan AI</p>
      </div>

      <p className="text-sm leading-relaxed text-white/65">
        Kalau hasil Kecamatan {namaKec} masih terasa membingungkan, minta AI menjelaskannya dengan bahasa yang lebih sederhana.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((item) => (
          <button
            key={item}
            onClick={() => void askAi(item)}
            disabled={aiState.status === "loading"}
            className="rounded-full border border-white/10 px-4 py-2 text-[11px] text-white/60 transition-all hover:border-emerald-500/30 hover:bg-emerald-500/[0.06] hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void askAi(question);
            }
          }}
          placeholder="Tulis pertanyaanmu di sini..."
          disabled={aiState.status === "loading"}
          className="flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-[13px] text-white/70 outline-none transition-colors placeholder:text-white/35 focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/10 disabled:opacity-40"
        />
        <button
          onClick={() => void askAi(question)}
          disabled={aiState.status === "loading" || !question.trim()}
          className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-emerald-500/20 px-4 py-3 text-xs font-medium text-emerald-400 transition-all hover:bg-emerald-500/10 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tanya AI
        </button>
      </div>

      <AnimatePresence mode="wait">
        {aiState.status === "loading" && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3"
          >
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            <span className="text-[12px] text-white/55">AI sedang menyusun penjelasan...</span>
          </motion.div>
        )}

        {aiState.status === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-2xl border border-white/8 bg-black/20 p-4"
          >
            <p className="whitespace-pre-line text-[13px] leading-relaxed text-white/75">
              {aiState.data.penjelasan}
            </p>
          </motion.div>
        )}

        {aiState.status === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-2xl border border-amber-500/15 bg-amber-500/[0.05] p-3"
          >
            <p className="text-[12px] leading-relaxed text-amber-200/90">{aiState.error}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">{label}</p>
      <p className={cn("mt-2 text-xl font-semibold text-white", highlight)}>{value}</p>
    </div>
  );
}

function MiniStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-3 text-center">
      <div className="mb-[3px] text-[10px] text-white/40">{label}</div>
      <div className="text-[13px] font-semibold text-white/80">
        {value}
        {unit ? <span className="text-[9px] font-normal text-white/30">{unit}</span> : null}
      </div>
    </div>
  );
}
