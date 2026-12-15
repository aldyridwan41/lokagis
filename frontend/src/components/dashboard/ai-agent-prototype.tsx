"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Bot,
  CircleAlert,
  Loader2,
  MapPin,
  MessageCircleQuestion,
  RefreshCcw,
  Send,
  Sparkles,
} from "lucide-react";

interface Props {
  selectedKecamatan: string;
}

type ResponseType = "summary" | "drivers" | "competition" | "comparison";

/**
 * Prototipe AI Agent LokaGIS, disusun bergaya aplikasi chat.
 *
 * Peran agent adalah ANALIS PENAFSIR: menerangkan arti nilai Market Potential
 * Index yang sudah dihasilkan proses AHP dan Weighted Overlay, dengan bersandar
 * pada nilai indikator, bobot, dan besar kontribusinya. Agent tidak menghitung
 * indeks, tidak mengubah nilai maupun kategorinya, dan tidak menentukan lokasi
 * usaha terbaik.
 *
 * Seluruh angka pada komponen ini masih dummy karena statusnya prototipe.
 */

const QUICK_PROMPTS: Array<{
  label: string;
  prompt: string;
  responseType: ResponseType;
}> = [
  {
    label: "Ringkas potensi pasar",
    prompt: "Ringkas potensi pasar wilayah ini.",
    responseType: "summary",
  },
  {
    label: "Faktor paling berpengaruh",
    prompt: "Faktor apa yang paling berpengaruh?",
    responseType: "drivers",
  },
  {
    label: "Baca tingkat persaingan",
    prompt: "Bagaimana tingkat persaingan kulinernya?",
    responseType: "competition",
  },
  {
    label: "Bandingkan wilayah",
    prompt: "Bandingkan dengan Kecamatan Tamalanrea.",
    responseType: "comparison",
  },
];

/**
 * Nilai contoh indikator. Dipakai hanya sebagai bahan kalimat jawaban agent,
 * bukan untuk divisualisasikan sebagai grafik.
 */
const DUMMY_INDICATORS = [
  { label: "Permintaan pasar", value: 82 },
  { label: "Persaingan kuliner", value: 68 },
  { label: "Aktivitas wilayah", value: 76 },
];

const DUMMY_INDEKS = 78;
const DUMMY_INDEKS_PEMBANDING = 64;

/**
 * Label kategori untuk `DUMMY_INDEKS`. Ditulis sebagai konstanta, bukan
 * diturunkan dari ambang batas di komponen ini, supaya aturan klasifikasi tetap
 * menjadi milik backend dan tidak terduplikasi di lapisan tampilan.
 */
const DUMMY_KATEGORI = "Tinggi";

const PERTANYAAN_AWAL = "Ringkas potensi pasar wilayah ini.";

function getResponseType(question: string): ResponseType {
  const normalized = question.toLowerCase();
  if (normalized.includes("banding") || normalized.includes("tamalanrea")) return "comparison";
  if (normalized.includes("saing") || normalized.includes("kompetitor")) return "competition";
  if (normalized.includes("faktor") || normalized.includes("pengaruh") || normalized.includes("kenapa")) {
    return "drivers";
  }
  return "summary";
}

/** Satu bentuk jawaban untuk semua jenis pertanyaan: judul, tafsiran, rincian. */
interface IsiJawaban {
  judul: string;
  tafsiran: string;
  rincian: Array<{ label: string; nilai: string }>;
  penutup: string;
}

function susunJawaban(area: string, responseType: ResponseType): IsiJawaban {
  if (responseType === "comparison") {
    return {
      judul: "Perbandingan nilai indeks",
      tafsiran:
        `Pada simulasi ini nilai indeks Kecamatan ${area} berada di angka ${DUMMY_INDEKS}, ` +
        `sedangkan Tamalanrea di angka ${DUMMY_INDEKS_PEMBANDING}. Selisihnya muncul karena ` +
        "nilai indikator kedua wilayah berbeda, sementara bobot tiap indikator sama untuk semua wilayah.",
      rincian: [
        { label: `${area} — indeks`, nilai: `${DUMMY_INDEKS}/100` },
        { label: `${area} — permintaan pasar`, nilai: "82/100" },
        { label: `${area} — persaingan kuliner`, nilai: "68/100" },
        { label: "Tamalanrea — indeks", nilai: `${DUMMY_INDEKS_PEMBANDING}/100` },
        { label: "Tamalanrea — permintaan pasar", nilai: "74/100" },
        { label: "Tamalanrea — persaingan kuliner", nilai: "57/100" },
      ],
      penutup:
        "Angka di atas hanya menerangkan posisi nilai masing-masing wilayah, bukan penilaian mana yang lebih layak dijadikan lokasi usaha.",
    };
  }

  if (responseType === "competition") {
    return {
      judul: "Peran jumlah usaha sejenis pada indeks",
      tafsiran:
        `Nilai persaingan kuliner di Kecamatan ${area} tercatat 68 dari 100, tergolong menengah ke atas. ` +
        "Angka inilah yang ikut menahan nilai indeks agar tidak sepenuhnya mengikuti tingginya permintaan pasar.",
      rincian: [
        { label: "Persaingan kuliner", nilai: "68/100" },
        { label: "Permintaan pasar", nilai: "82/100" },
        { label: "Nilai indeks akhir", nilai: `${DUMMY_INDEKS}/100` },
      ],
      penutup:
        "Jadi indeks wilayah ini tidak dibaca hanya dari ramainya pasar, tetapi juga dari banyaknya usaha sejenis yang sudah ada di sana.",
    };
  }

  if (responseType === "drivers") {
    return {
      judul: "Indikator penyumbang terbesar",
      tafsiran:
        `Nilai indeks Kecamatan ${area} paling banyak dibentuk oleh kepadatan penduduk, ` +
        "disusul banyaknya titik keramaian. Keduanya bernilai tinggi, sehingga porsi " +
        "sumbangannya terhadap indeks juga paling besar.",
      rincian: [
        { label: "Kepadatan penduduk", nilai: "Sumbangan terbesar" },
        { label: "Titik keramaian", nilai: "Sumbangan besar" },
        { label: "UMKM kuliner sejenis", nilai: "Menahan nilai indeks" },
      ],
      penutup:
        "Urutan sumbangan ini berasal dari nilai indikator wilayah dikalikan bobot masing-masing indikator.",
    };
  }

  return {
    judul: `Nilai indeks Kecamatan ${area} tergolong tinggi`,
    tafsiran:
      `Kecamatan ${area} memperoleh nilai indeks ${DUMMY_INDEKS} dari 100 pada simulasi ini. ` +
      "Nilai tersebut terbentuk dari tiga indikator yang disetarakan lebih dahulu ke skala yang sama, " +
      "lalu dikalikan bobotnya dan dijumlahkan menjadi satu nilai.",
    rincian: [
      ...DUMMY_INDICATORS.map((indicator) => ({
        label: indicator.label,
        nilai: `${indicator.value}/100`,
      })),
      { label: "Nilai indeks akhir", nilai: `${DUMMY_INDEKS}/100` },
    ],
    penutup:
      "Penjelasan ini hanya menerangkan asal nilai indeks tersebut, tanpa mengubah hasil perhitungannya.",
  };
}

// ─── Riwayat percakapan ──────────────────────────────────────────────────────

type Pesan =
  | { id: number; peran: "pengguna"; teks: string }
  | { id: number; peran: "agent"; isi: IsiJawaban };

function percakapanAwal(area: string): Pesan[] {
  return [
    { id: 1, peran: "pengguna", teks: PERTANYAAN_AWAL },
    { id: 2, peran: "agent", isi: susunJawaban(area, "summary") },
  ];
}

export default function AiAgentPrototype({ selectedKecamatan }: Props) {
  const demoArea = selectedKecamatan || "Panakkukang";
  const [question, setQuestion] = useState("");
  const [pesan, setPesan] = useState<Pesan[]>(() => percakapanAwal(demoArea));
  const [isThinking, setIsThinking] = useState(false);
  const timerRef = useRef<number | null>(null);
  const idRef = useRef(2);
  const daftarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Menjaga pesan terbaru selalu terlihat, seperti perilaku aplikasi chat.
  useEffect(() => {
    const daftar = daftarRef.current;
    if (daftar) daftar.scrollTop = daftar.scrollHeight;
  }, [pesan, isThinking]);

  const askAgent = (prompt: string, nextResponseType?: ResponseType) => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isThinking) return;

    if (timerRef.current) window.clearTimeout(timerRef.current);

    idRef.current += 1;
    setPesan((sebelumnya) => [
      ...sebelumnya,
      { id: idRef.current, peran: "pengguna", teks: trimmedPrompt },
    ]);
    setQuestion("");
    setIsThinking(true);

    timerRef.current = window.setTimeout(() => {
      const jenis = nextResponseType ?? getResponseType(trimmedPrompt);
      idRef.current += 1;
      setPesan((sebelumnya) => [
        ...sebelumnya,
        { id: idRef.current, peran: "agent", isi: susunJawaban(demoArea, jenis) },
      ]);
      setIsThinking(false);
    }, 650);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    askAgent(question);
  };

  const resetDemo = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    idRef.current = 2;
    setQuestion("");
    setPesan(percakapanAwal(demoArea));
    setIsThinking(false);
  };

  return (
    <div
      id="ai-agent-preview"
      className="mt-5 flex w-full min-w-0 max-w-full flex-col overflow-hidden rounded-[28px] border border-emerald-400/18 bg-[#07110e] shadow-[0_24px_80px_rgba(0,0,0,0.22)]"
    >
      {/* ── Kepala ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3.5 sm:px-5 md:px-6">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-400/12 text-emerald-300">
          <Bot className="h-4.5 w-4.5" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#07110e] bg-emerald-400" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-white">Loka AI</h3>
            <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-200">
              Data simulasi
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-white/42">
            Menjelaskan arti nilai indeks potensi pasar
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemo}
          aria-label="Mulai ulang percakapan"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/10 px-3 text-[11px] font-medium text-white/55 transition-colors hover:border-white/18 hover:bg-white/[0.05] hover:text-white/80"
        >
          <RefreshCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Mulai ulang</span>
        </button>
      </div>

      {/* ── Kartu konteks ringkas ─────────────────────────────────────── */}
      <div className="border-b border-white/8 px-4 py-2.5 sm:px-5 md:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-white/9 bg-white/[0.03] px-3.5 py-2.5">
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300/70" />
            <span className="truncate text-[12px] font-medium text-white/80">
              {demoArea}
            </span>
          </span>

          <span className="h-3 w-px bg-white/10" aria-hidden="true" />

          <span className="text-[11px] text-white/45">
            Indeks{" "}
            <span className="font-semibold tabular-nums text-white/80">
              {DUMMY_INDEKS}
              <span className="font-normal text-white/35">/100</span>
            </span>
          </span>

          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            {DUMMY_KATEGORI}
          </span>

          {!selectedKecamatan && (
            <span className="ml-auto text-[10px] text-white/30">
              Contoh wilayah, belum dipilih di peta
            </span>
          )}
        </div>
      </div>

      {/* ── Percakapan ────────────────────────────────────────────────── */}
      <div
        ref={daftarRef}
        aria-live="polite"
        aria-label="Percakapan dengan Loka AI"
        className="min-w-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5 md:px-6 [max-height:26rem]"
      >
        {pesan.map((item) =>
          item.peran === "pengguna" ? (
            <div key={item.id} className="flex justify-end">
              <p className="max-w-[85%] break-words rounded-2xl rounded-br-md bg-white/[0.08] px-3.5 py-2.5 text-xs leading-5 text-white/75">
                {item.teks}
              </p>
            </div>
          ) : (
            <div key={item.id} className="flex min-w-0 items-start gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-400/12 text-emerald-300">
                <Sparkles className="h-3 w-3" />
              </div>
              <AgentResponse isi={item.isi} />
            </div>
          ),
        )}

        {isThinking && (
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-400/12 text-emerald-300">
              <Sparkles className="h-3 w-3" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-emerald-300/10 bg-emerald-400/[0.035] px-3.5 py-2.5 text-xs text-white/50">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
              Loka sedang membaca indikator...
            </div>
          </div>
        )}
      </div>

      {/* ── Pertanyaan cepat dan input ────────────────────────────────── */}
      <div className="border-t border-white/8 px-4 py-3.5 sm:px-5 md:px-6">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => askAgent(item.prompt, item.responseType)}
              disabled={isThinking}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.025] px-3 py-1.5 text-[11px] text-white/55 transition-colors hover:border-emerald-300/25 hover:bg-emerald-400/[0.06] hover:text-emerald-200 disabled:cursor-wait disabled:opacity-45"
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex min-w-0 gap-2">
          <div className="relative min-w-0 flex-1">
            <MessageCircleQuestion className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/28" />
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              disabled={isThinking}
              placeholder="Tanyakan arti nilai indeks wilayah ini..."
              aria-label="Pertanyaan untuk Loka AI"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.035] pl-11 pr-4 text-sm text-white/78 outline-none transition-colors placeholder:text-white/28 focus:border-emerald-400/35 focus:bg-white/[0.05] focus:ring-2 focus:ring-emerald-400/10 disabled:cursor-wait disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={!question.trim() || isThinking}
            aria-label="Kirim pertanyaan"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-400 text-emerald-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-35"
          >
            {isThinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </div>

      {/* ── Catatan batasan ──────────────────────────────────────────── */}
      <div className="flex items-start gap-2.5 border-t border-amber-200/10 bg-amber-300/[0.035] px-4 py-3 sm:px-5 md:px-6">
        <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200/70" />
        <p className="text-[10px] leading-4 text-amber-100/55">
          Seluruh angka dan jawaban pada prototipe ini adalah data dummy sementara, bukan hasil analisis wilayah sebenarnya.
        </p>
      </div>
    </div>
  );
}

/**
 * Satu pola tampilan untuk semua jenis jawaban: judul, paragraf tafsiran,
 * daftar rincian, lalu satu kalimat penutup.
 */
function AgentResponse({ isi }: { isi: IsiJawaban }) {
  return (
    <div className="min-w-0 max-w-[92%] overflow-hidden rounded-2xl rounded-tl-md border border-emerald-300/10 bg-emerald-400/[0.035] p-3.5 text-xs leading-5 text-white/66 [overflow-wrap:anywhere]">
      <p className="mb-1.5 text-[13px] font-semibold leading-5 text-white/88">
        {isi.judul}
      </p>

      <p>{isi.tafsiran}</p>

      <dl className="mt-3 divide-y divide-white/6 rounded-xl border border-white/8 bg-black/15">
        {isi.rincian.map((baris) => (
          <div
            key={baris.label}
            className="flex items-center justify-between gap-3 px-3 py-1.5"
          >
            <dt className="min-w-0 truncate text-[11px] text-white/55">{baris.label}</dt>
            <dd className="shrink-0 text-[11px] font-medium tabular-nums text-white/78">
              {baris.nilai}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-2.5 text-white/48">{isi.penutup}</p>
    </div>
  );
}
