"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, resendOtp, verifyEmail } from "@/lib/api/auth";
import { archiveLegacyBusinessProfile } from "@/lib/legacy-business-profile";
import { cn } from "@/lib/utils";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const OTP_VALIDITY_MINUTES = 10;

interface VerifyEmailCardProps {
  email: string;
}

export default function VerifyEmailCard({ email }: VerifyEmailCardProps) {
  const [digits, setDigits] = useState<string[]>(
    Array.from({ length: OTP_LENGTH }, () => ""),
  );
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const otp = digits.join("");
  const isOtpComplete = otp.length === OTP_LENGTH;

  const handleDigitChange = (index: number, rawValue: string) => {
    const value = rawValue.replace(/\D/g, "").slice(-1);
    setError("");
    setInfo("");
    setDigits((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });

    if (value && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array.from({ length: OTP_LENGTH }, () => "");
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    setError("");
    setInfo("");
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputsRef.current[focusIndex]?.focus();
  };

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isOtpComplete) {
      setError("Masukkan 6 digit kode verifikasi.");
      return;
    }

    setError("");
    setInfo("");
    setIsVerifying(true);

    try {
      const response = await verifyEmail({ email, otp });
      toast.success("Email berhasil diverifikasi.");
      archiveLegacyBusinessProfile();
      window.location.href = response.user.hasCompletedBusinessProfile
        ? "/dashboard"
        : "/dashboard/profil-usaha";
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Verifikasi email gagal. Silakan coba lagi.";
      setError(message);
      toast.error(message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    setError("");
    setInfo("");
    setIsResending(true);

    try {
      const response = await resendOtp(email);
      setInfo(response.message);
      toast.success(response.message);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      const message =
        err instanceof AuthApiError
          ? err.message
          : "Gagal mengirim ulang kode verifikasi.";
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
          Verifikasi Email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          Kode verifikasi 6 digit telah dikirim ke{" "}
          <span className="font-medium text-neutral-100">{email}</span>
        </p>
        <p className="mt-2 text-xs text-neutral-500">
          Masukkan kode tersebut untuk mengaktifkan akun LokaGIS Anda.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>Kode berlaku selama {OTP_VALIDITY_MINUTES} menit.</span>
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

      <form onSubmit={handleVerify} className="mt-6 space-y-5">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(element) => {
                inputsRef.current[index] = element;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              aria-label={`Digit kode verifikasi ${index + 1}`}
              onChange={(event) => handleDigitChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              className={cn(
                "h-12 w-full min-w-0 rounded-xl border bg-neutral-950/60 text-center text-xl font-semibold text-neutral-100 shadow-inner shadow-black/40 transition-colors focus:outline-none sm:h-14 sm:text-2xl",
                digit
                  ? "border-emerald-500/70 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/70"
                  : "border-neutral-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/70",
              )}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={isVerifying || !isOtpComplete}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_14px_35px_rgba(16,185,129,0.45)] transition hover:bg-emerald-400 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500/80 disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
          {isVerifying ? "Memverifikasi..." : "Verifikasi Email"}
        </button>

        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={isResending || cooldown > 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:border-neutral-700 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {isResending
            ? "Mengirim ulang..."
            : cooldown > 0
              ? `Kirim Ulang Kode (${cooldown}s)`
              : "Kirim Ulang Kode"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs leading-relaxed text-neutral-500">
        Tidak menerima kode? Periksa folder spam atau kirim ulang kode setelah
        cooldown berakhir.
      </p>

      <div className="mt-4 flex justify-center">
        <Link
          href="/auth?mode=login"
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-neutral-200 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke halaman masuk
        </Link>
      </div>
    </div>
  );
}
