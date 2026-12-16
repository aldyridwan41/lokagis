"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, resetPassword } from "@/lib/api/auth";

type ResetStatus =
  | "loading"
  | "form"
  | "submitting"
  | "success"
  | "expired"
  | "used"
  | "invalid";

export default function ResetPasswordCard() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<ResetStatus>("loading");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      const rawHash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const params = new URLSearchParams(rawHash);
      const tokenValue = params.get("token")?.trim();

      if (!tokenValue) {
        setStatus("invalid");
        return;
      }

      setToken(tokenValue);
      setStatus("form");
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (password !== confirmation) {
      setError("Konfirmasi kata sandi belum cocok.");
      return;
    }

    setStatus("submitting");
    try {
      await resetPassword(token, password);
      setStatus("success");
      window.history.replaceState(null, "", window.location.pathname);
      toast.success("Kata sandi berhasil diperbarui.");
    } catch (err) {
      if (err instanceof AuthApiError) {
        if (
          err.code === "PASSWORD_RESET_EXPIRED" ||
          err.message.toLowerCase().includes("kedaluwarsa")
        ) {
          setStatus("expired");
          setLinkError(err.message);
        } else if (
          err.code === "PASSWORD_RESET_USED" ||
          err.message.toLowerCase().includes("sudah digunakan")
        ) {
          setStatus("used");
          setLinkError(err.message);
        } else {
          setStatus("form");
          setError(err.message);
        }
        toast.error(err.message);
      } else {
        setStatus("form");
        setError("Kata sandi belum dapat diperbarui. Silakan coba lagi.");
        toast.error("Kata sandi belum dapat diperbarui. Silakan coba lagi.");
      }
    }
  };

  if (status === "loading") {
    return (
      <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-neutral-900 p-10 text-center shadow-xl">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-emerald-400" />
        <p className="mt-4 text-sm text-neutral-400">
          Memeriksa tautan reset kata sandi...
        </p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-800 p-8 text-center shadow-xl sm:px-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-neutral-50">
          Kata Sandi Diperbarui
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          Kata sandi akun LokaGIS Anda berhasil diubah. Silakan masuk kembali
          menggunakan kata sandi baru.
        </p>
        <Link
          href="/auth?mode=login"
          className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 transition hover:bg-emerald-400"
        >
          Masuk ke LokaGIS
        </Link>
      </div>
    );
  }

  if (status === "expired" || status === "used" || status === "invalid") {
    const title =
      status === "expired"
        ? "Tautan Kedaluwarsa"
        : status === "used"
          ? "Tautan Sudah Digunakan"
          : "Tautan Tidak Valid";
    const defaultMessage =
      status === "expired"
        ? "Tautan reset kata sandi sudah kedaluwarsa. Silakan minta tautan baru."
        : status === "used"
          ? "Tautan reset kata sandi sudah pernah digunakan."
          : "Tautan reset kata sandi tidak valid.";

    return (
      <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-800 p-8 text-center shadow-xl sm:px-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
          {status === "expired" ? (
            <Clock3 className="h-7 w-7" />
          ) : (
            <ShieldAlert className="h-7 w-7" />
          )}
        </div>
        <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-neutral-50">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          {linkError || defaultMessage}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          Buka halaman lupa kata sandi untuk meminta tautan reset yang baru.
        </p>
        <Link
          href="/auth?mode=login"
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 transition hover:bg-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Halaman Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-800 p-6 pt-8 pb-8 shadow-xl sm:px-10 sm:py-10">
      <div className="flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-900 shadow-[0_0_0_1px_rgba(82,82,91,0.7)]">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-neutral-950">
            <KeyRound className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      <div className="mt-6 text-center">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-neutral-50">
          Buat Kata Sandi Baru
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          Masukkan kata sandi baru untuk akun LokaGIS Anda.
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="new-password"
            className="block text-xs font-medium uppercase tracking-[0.16em] text-neutral-400"
          >
            Kata Sandi Baru
          </label>
          <div className="flex items-center rounded-xl border border-neutral-800 bg-neutral-950/60 px-3 py-2.5 text-sm text-neutral-100 transition-colors focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/70">
            <Lock className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              placeholder="Minimal 8 karakter"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className="ml-3 min-w-0 flex-1 bg-transparent text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="ml-2 rounded-full px-2 py-1 text-neutral-400 transition hover:bg-neutral-800/80 hover:text-neutral-100"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="confirm-new-password"
            className="block text-xs font-medium uppercase tracking-[0.16em] text-neutral-400"
          >
            Konfirmasi Kata Sandi
          </label>
          <div className="flex items-center rounded-xl border border-neutral-800 bg-neutral-950/60 px-3 py-2.5 text-sm text-neutral-100 transition-colors focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/70">
            <Lock className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
            <input
              id="confirm-new-password"
              type={showPassword ? "text" : "password"}
              value={confirmation}
              onChange={(event) => {
                setConfirmation(event.target.value);
                setError("");
              }}
              placeholder="Ulangi kata sandi baru"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className="ml-3 min-w-0 flex-1 bg-transparent text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_14px_35px_rgba(16,185,129,0.45)] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "submitting" && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          {status === "submitting"
            ? "Menyimpan..."
            : "Simpan Kata Sandi Baru"}
        </button>
      </form>
    </div>
  );
}
