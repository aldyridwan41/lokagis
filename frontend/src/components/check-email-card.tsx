"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock3,
  Info,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { LokaGisLogo } from "@/components/brand/lokagis-logo";
import { AuthApiError, resendVerification } from "@/lib/api/auth";

const RESEND_COOLDOWN_SECONDS = 60;

const buttonClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#23262b] px-4 text-sm font-semibold text-white transition-colors hover:border-white/20 hover:bg-[#2b2f35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

interface CheckEmailCardProps {
  email: string;
  mode?: "login" | "register";
}

export default function CheckEmailCard({
  email,
  mode = "register",
}: CheckEmailCardProps) {
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const isLogin = mode === "login";

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    setError("");
    setInfo("");
    setIsResending(true);

    try {
      const response = await resendVerification(email);
      setInfo(response.message);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Gagal mengirim ulang tautan. Silakan coba lagi.";
      if (err instanceof AuthApiError && err.status === 429) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full max-w-[440px] rounded-[28px] border border-white/[0.08] bg-[#121416] px-6 py-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-10 sm:py-10">
      <div className="flex justify-center">
        <LokaGisLogo
          size="md"
          showSubtext={false}
          variant="full"
          className="justify-center"
        />
      </div>

      <div className="mt-6">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[30px]">
          Cek Email Anda
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
          {isLogin
            ? "Jika email ini terdaftar, kami telah mengirim tautan masuk ke"
            : "Kami telah mengirim tautan aman ke"}
        </p>
        <p className="mt-2 break-all rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-2.5 text-sm font-semibold text-white">
          {email}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-zinc-400">
          {isLogin ? (
            <>
              Buka email dari LokaGIS, lalu tekan tombol{" "}
              <span className="font-medium text-zinc-200">
                Masuk ke LokaGIS
              </span>{" "}
              untuk melanjutkan ke Dashboard. Tidak ada langkah verifikasi
              tambahan.
            </>
          ) : (
            <>
              Buka email dari LokaGIS, lalu tekan tombol di dalam email untuk
              melanjutkan ke Dashboard. Tautan akan memverifikasi email atau
              membuka sesi Anda tanpa langkah verifikasi tambahan.
            </>
          )}
        </p>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] px-4 py-3 text-left text-xs leading-relaxed text-emerald-200/85">
        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
        <span>
          Tautan berlaku selama <strong className="font-semibold">15 menit</strong>{" "}
          dan hanya dapat digunakan sekali.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/[0.08] px-4 py-3 text-left text-sm leading-relaxed text-rose-200"
        >
          {error}
        </div>
      )}

      {info && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-left text-sm leading-relaxed text-emerald-200"
        >
          {info}
        </div>
      )}

      <div className="mt-6 space-y-3">
        <Link
          href={isLogin ? "/auth?mode=login" : "/auth"}
          className={`${buttonClass} no-underline`}
        >
          Gunakan Email Lain
        </Link>
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={isResending || cooldown > 0}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-transparent px-4 text-xs font-semibold text-zinc-300 transition-colors hover:border-white/15 hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isResending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isResending
            ? "Mengirim ulang..."
            : cooldown > 0
              ? `Kirim Ulang Tautan (${cooldown}s)`
              : "Kirim Ulang Tautan"}
        </button>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-left text-xs leading-relaxed text-zinc-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
        <span>
          Tidak menerima email? Periksa folder Spam atau Promosi, pastikan
          alamat email sudah benar, lalu kirim ulang tautan setelah cooldown
          berakhir.
        </span>
      </div>
    </div>
  );
}
