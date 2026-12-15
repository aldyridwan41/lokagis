"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, Sparkles, X, Loader2, MessageSquare } from "lucide-react";
import { jelaskanDenganAI } from "@/lib/api/market-potential";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";

interface Props {
  activeKecamatan: KecamatanRankItem | null;
}

interface Message {
  sender: "ai" | "user";
  text: string;
}

export default function FloatingAIAgent({ activeKecamatan }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "ai",
      text: "Halo! Saya AI Agent LokaGIS. Saya dapat membantu menganalisis potensi pasar 15 kecamatan di Kota Makassar berdasarkan data kependudukan, POI, UMKM kuliner, dan aksesibilitas.",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevKecamatanRef = useRef<KecamatanRankItem | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  // Auto-open chat saat kecamatan dipilih dari peta
  useEffect(() => {
    if (activeKecamatan && activeKecamatan !== prevKecamatanRef.current) {
      setOpen(true);
      // Tambah pesan otomatis tentang kecamatan yang dipilih beserta indikator
      if (prevKecamatanRef.current === null || prevKecamatanRef.current.id !== activeKecamatan.id) {
        const d = activeKecamatan.ringkasanData;
        const indicatorText = [
          `👥 Kepadatan Penduduk: ${d.kepadatanPenduduk.toLocaleString()} jiwa/km²`,
          `📍 POI Keramaian: ${d.poi} titik/km²`,
          `🍜 Usaha Kuliner Sejenis: ${d.jumlahUmkmKompetitor} titik/km²`,
          `🚗 Aksesibilitas: ${d.aksesibilitas} km jalan/km²`,
        ].join("\n");

        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: `📍 Kecamatan **${activeKecamatan.nama}** dipilih.\n\nSkor Potensi: ${activeKecamatan.skor}/100 (Rank #${activeKecamatan.rank})\nKelas: ${activeKecamatan.kelas.toUpperCase()}\n\n📊 **Data Indikator:**\n${indicatorText}\n\nMau saya jelaskan analisisnya lebih detail?`,
          },
        ]);
      }
    }
    prevKecamatanRef.current = activeKecamatan;
  }, [activeKecamatan]);

  const handleSend = async (questionText?: string) => {
    const q = questionText || input.trim();
    if (!q || loading) return;

    const userMsg: Message = { sender: "user", text: q };
    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInput("");
    setLoading(true);

    try {
      const res = await jelaskanDenganAI({
        kecamatan: activeKecamatan ? { id: activeKecamatan.id, nama: activeKecamatan.nama } : null,
        indicators: ["kepadatan_penduduk", "poi", "jumlah_umkm_kompetitor", "aksesibilitas"],
        ringkasanData: activeKecamatan ? activeKecamatan.ringkasanData : null,
        result: activeKecamatan
          ? {
              potentialClass: activeKecamatan.kelas,
              score: activeKecamatan.skor,
              rank: activeKecamatan.rank,
              insight: `Rank #${activeKecamatan.rank} dari 15 kecamatan. Kelas ${activeKecamatan.kelas.toUpperCase()}. Skor: ${activeKecamatan.skor}/100.`,
            }
          : null,
        pertanyaan: q,
      });

      setMessages((prev) => [...prev, { sender: "ai", text: res.penjelasan }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "Maaf, sistem AI sedang mengalami kendala. Pastikan backend server berjalan dengan baik.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[3000]">
      {/* Floating Toggle Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="group flex items-center gap-3 rounded-full border border-emerald-500/30 bg-[#0d141c]/90 px-4 py-3 shadow-[0_8px_32px_rgba(16,185,129,0.25)] backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-emerald-400 hover:bg-[#111c27]"
        >
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <Bot className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold text-white">AI Agent LokaGIS</p>
            <p className="text-[10px] text-emerald-400/80">Tanya seputar data Web GIS</p>
          </div>
        </button>
      )}

      {/* Floating Popup Chat Panel */}
      {open && (
        <div className="flex h-[540px] w-[380px] max-w-[calc(100vw-32px)] flex-col rounded-3xl border border-white/10 bg-[#0a0f16]/95 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-semibold text-white">AI Agent LokaGIS</h3>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-medium text-emerald-300">
                    Live DB
                  </span>
                </div>
                <p className="text-[11px] text-white/50">
                  {activeKecamatan
                    ? `Aktif: ${activeKecamatan.nama} (Rank #${activeKecamatan.rank})`
                    : "Pilih kecamatan untuk analisis spesifik"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Active Kecamatan Context Pill */}
          {activeKecamatan && (
            <div className="border-b border-white/5 bg-emerald-500/5 px-5 py-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white">
                  📍 {activeKecamatan.nama}
                </span>
                <span className="text-[10px] text-emerald-400">
                  Skor: {activeKecamatan.skor}/100 • Kelas: {activeKecamatan.kelas.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5">
                  <span className="text-white/40">👥</span>
                  <span className="text-white/60">{activeKecamatan.ringkasanData.kepadatanPenduduk.toLocaleString()} jiwa/km²</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5">
                  <span className="text-white/40">📍</span>
                  <span className="text-white/60">{activeKecamatan.ringkasanData.poi} titik/km²</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5">
                  <span className="text-white/40">🍜</span>
                  <span className="text-white/60">{activeKecamatan.ringkasanData.jumlahUmkmKompetitor} titik/km²</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5">
                  <span className="text-white/40">🚗</span>
                  <span className="text-white/60">{activeKecamatan.ringkasanData.aksesibilitas} km jalan/km²</span>
                </div>
              </div>
            </div>
          )}

          {/* Chat Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-emerald-500 text-emerald-950 font-medium rounded-br-none"
                      : "bg-white/[0.06] text-white/90 border border-white/10 rounded-bl-none"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-white/70">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Menganalisis data GIS database...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Preset Recommendation Chips */}
          <div className="flex gap-1.5 overflow-x-auto px-4 py-2 border-t border-white/5 scrollbar-none">
            {[
              "Analisis 4 Indikator Spasial",
              "Kependudukan & POI",
              "Pesaing & Aksesibilitas",
            ].map((chip) => (
              <button
                key={chip}
                onClick={() => void handleSend(chip)}
                disabled={loading}
                className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] text-white/70 transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300 disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <div className="border-t border-white/10 p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanyakan sesuatu ke AI Agent..."
                disabled={loading}
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder-white/40 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-emerald-950 font-semibold transition-all hover:bg-emerald-400 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
