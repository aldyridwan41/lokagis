"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, resendVerification } from "@/lib/api/auth";

const RESEND_COOLDOWN_SECONDS = 60;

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
      toast.success(response.message);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Gagal mengirim ulang tautan.";
      setError(message);
      toast.error(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full max-w-md border border-neutral-800 rounded-3xl bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-800 p-6 pt-8 pb-8 shadow-xl sm:px-10 sm:py-10">
      <div className="flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-900 shadow-[0_0_0_1px_rgba(82,82,91,0.7)]">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-neutral-950">
            <MailCheck className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      <div className="mt-6 text-center">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-neutral-50">
          Cek Email Anda
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          {isLogin
            ? "Jika email terdaftar, kami telah mengirim tautan masuk ke "
            : "Kami telah mengirim tautan verifikasi ke "}
          <span className="font-medium text-neutral-100">{email}</span>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          {isLogin ? (
            <>
              Buka email dari LokaGIS, lalu tekan tombol{" "}
              <span className="font-medium text-neutral-300">
                Masuk ke LokaGIS
              </span>{" "}
              untuk melanjutkan.
            </>
          ) : (
            <>
              Buka email dari LokaGIS, lalu tekan tombol{" "}
              <span className="font-medium text-neutral-300">
                Verifikasi Email
              </span>{" "}
              untuk mengaktifkan akun Anda.
            </>
          )}
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] px-4 py-3 text-xs text-emerald-300 flex items-center justify-center text-center">
        Tautan berlaku selama 15 menit dan hanya dapat digunakan sekali.
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
          {error}
        </div>
      )}

      {info && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {info}
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={isResending || cooldown > 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_14px_35px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {isResending
            ? "Mengirim ulang..."
            : cooldown > 0
              ? `Kirim Ulang Tautan (${cooldown}s)`
              : "Kirim Ulang Tautan"}
        </button>
      </div>

      <p className="mt-5 text-center text-xs leading-relaxed text-neutral-500">
        Tidak menerima email? Periksa folder spam atau promosi, lalu kirim ulang
        tautan setelah cooldown berakhir.
      </p>

      <div className="mt-4 flex justify-center">
        <Link
          href={isLogin ? "/auth?mode=login" : "/auth"}
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-neutral-200 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isLogin ? "Kembali ke halaman masuk" : "Kembali ke halaman daftar"}
        </Link>
      </div>
    </div>
  );
}
