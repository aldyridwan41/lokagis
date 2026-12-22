"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bot, Loader2, MapPin, Send, Sparkles, X } from "lucide-react";
import { jelaskanDenganAI } from "@/lib/api/market-potential";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";

interface Props {
  activeKecamatan: KecamatanRankItem | null;
}

interface Message {
  sender: "ai" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "Ringkas potensi wilayah ini",
  "Jelaskan indikator utama wilayah ini",
  "Apa keterbatasan membaca data ini?",
];

export default function NavbarAIAgent({ activeKecamatan }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "ai",
      text: "Halo! Saya AI Agent LokaGIS. Pilih kecamatan di peta, lalu tanyakan informasi potensi wilayah berdasarkan data yang tersedia.",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSend = async (questionText?: string) => {
    const question = (questionText ?? input).trim();
    if (!question || loading) return;

    setMessages((prev) => [...prev, { sender: "user", text: question }]);
    if (!questionText) setInput("");
    setLoading(true);

    try {
      const response = await jelaskanDenganAI({
        kecamatan: activeKecamatan
          ? { id: activeKecamatan.id, nama: activeKecamatan.nama }
          : null,
        indicators: [
          "kepadatan_penduduk",
          "poi",
          "jumlah_umkm_kompetitor",
          "aksesibilitas",
        ],
        ringkasanData: activeKecamatan
          ? activeKecamatan.ringkasanData
          : null,
        result: activeKecamatan
          ? {
              potentialClass: activeKecamatan.kelas,
              score: activeKecamatan.skor,
              rank: activeKecamatan.rank,
              insight: `Rank #${activeKecamatan.rank} dari 15 kecamatan. Kelas ${activeKecamatan.kelas.toUpperCase()}. Skor: ${activeKecamatan.skor}/100.`,
            }
          : null,
        pertanyaan: question,
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text:
            response.penjelasan ||
            "Belum ada penjelasan yang dapat ditampilkan saat ini.",
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : "Maaf, sistem AI sedang mengalami kendala. Silakan coba lagi.";
      setMessages((prev) => [...prev, { sender: "ai", text: message }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="ai-agent-drawer"
        aria-label="Tanya AI LokaGIS"
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-emerald-400/30 bg-[#0b141d]/95 px-3.5 text-xs font-semibold text-emerald-100 shadow-[0_8px_24px_rgba(16,185,129,0.18)] backdrop-blur-xl transition-colors hover:border-emerald-300/60 hover:bg-[#10202b] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
      >
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        <span className="whitespace-nowrap">Tanya AI</span>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[2000]">
            <button
              type="button"
              aria-label="Tutup panel AI"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm cursor-default"
            />
            <aside
              id="ai-agent-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Tanya AI LokaGIS"
              className="absolute inset-y-0 right-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#080e16] shadow-2xl"
            >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-white">
                    Tanya AI LokaGIS
                  </h2>
                  <p className="mt-0.5 truncate text-[11px] text-white/50">
                    {activeKecamatan
                      ? `Konteks: Kecamatan ${activeKecamatan.nama}`
                      : "Belum ada kecamatan dipilih"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup panel AI"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activeKecamatan ? (
              <div className="space-y-2 border-b border-white/5 bg-emerald-500/[0.04] px-5 py-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-white">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      Kecamatan {activeKecamatan.nama}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] text-emerald-400">
                    Skor {activeKecamatan.skor}/100 •{" "}
                    {activeKecamatan.kelas.toUpperCase()}
                  </span>
                </div>
                <p className="text-[10px] leading-4 text-white/45">
                  Konteks berasal dari kecamatan yang sedang dieksplorasi pada
                  sesi ini. Alamat profil tidak dikirim ke AI.
                </p>
              </div>
            ) : (
              <div className="border-b border-white/5 bg-amber-500/[0.05] px-5 py-3 text-[11px] leading-5 text-amber-100/75">
                Pilih kecamatan pada peta atau daftar terlebih dahulu untuk
                analisis wilayah. AI tidak akan memilih atau mengarang
                kecamatan secara otomatis.
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={
                    message.sender === "user" ? "flex justify-end" : "flex justify-start"
                  }
                >
                  <div
                    className={
                      message.sender === "user"
                        ? "max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-none bg-emerald-500 px-4 py-3 font-medium leading-relaxed text-emerald-950"
                        : "max-w-[90%] whitespace-pre-line rounded-2xl rounded-bl-none border border-white/10 bg-white/[0.06] px-4 py-3 leading-relaxed text-white/90"
                    }
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-white/70">
                    <Loader2
                      className="h-4 w-4 animate-spin text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>Memuat penjelasan...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {activeKecamatan && (
              <div className="flex gap-1.5 overflow-x-auto border-t border-white/5 px-4 py-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSend(prompt)}
                    disabled={loading}
                    className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] text-white/70 transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300 disabled:opacity-50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div className="border-t border-white/10 p-3">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSend();
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor="ai-agent-input" className="sr-only">
                  Pertanyaan untuk Tanya AI LokaGIS
                </label>
                <input
                  id="ai-agent-input"
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={
                    activeKecamatan
                      ? "Tanyakan data kecamatan ini..."
                      : "Pilih kecamatan dulu, atau tulis pertanyaan umum..."
                  }
                  disabled={loading}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Kirim pertanyaan ke AI"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-emerald-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  {loading ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </form>
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-white/35">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Jawaban mengikuti data yang tersedia dan bukan klaim lokasi
                terbaik.
              </p>
            </div>
          </aside>
        </div>,
          document.body,
        )}
    </>
  );
}
