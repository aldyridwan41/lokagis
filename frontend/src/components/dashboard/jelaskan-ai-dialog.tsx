"use client";

import { useState, useEffect } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import type { AnalysisContextForAI } from "@/lib/types/analisis-pasar";
import { jelaskanDenganAI } from "@/lib/api/market-potential";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: AnalysisContextForAI;
}

export default function JelaskanDenganAIDialog({ open, onOpenChange, context }: Props) {
  const [penjelasan, setPenjelasan] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setPenjelasan("");

      void jelaskanDenganAI(context)
        .then((res) => {
          if (!cancelled) setPenjelasan(res.penjelasan);
        })
        .catch(() => {
          if (!cancelled) {
            setPenjelasan("Maaf, penjelasan tidak dapat dimuat saat ini. Silakan coba lagi.");
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, context]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => onOpenChange(false)} />

      {/* Dialog */}
      <div className="relative w-full max-w-md mx-4 bg-black/90 border border-white/10 backdrop-blur-3xl rounded-2xl shadow-[0_16px_64px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="text-sm font-medium text-white/80">Penjelasan Potensi Pasar</h3>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="w-6 h-6 flex items-center justify-center text-white/30 hover:text-white/70 bg-white/5 rounded-lg transition-colors"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4">
          {isLoading ? (
            <div className="flex items-center gap-3 py-6 text-sm text-white/40">
              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
              Sedang menyusun penjelasan...
            </div>
          ) : (
            <p className="text-xs text-white/70 leading-relaxed">{penjelasan}</p>
          )}
        </div>
      </div>
    </div>
  );
}
