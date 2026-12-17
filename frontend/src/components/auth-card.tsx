"use client";

import { useState } from "react";
import { Globe, Mail, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, getGoogleAuthUrl, login, register } from "@/lib/api/auth";
import { cn } from "@/lib/utils";

interface AuthCardProps {
  defaultMode?: "login" | "register";
  initialError?: string;
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_account_exists:
    "Email ini sudah terdaftar. Silakan masuk menggunakan Magic Link email.",
  google_email_not_verified:
    "Email akun Google Anda belum terverifikasi, sehingga pendaftaran otomatis tidak dapat dilanjutkan.",
  oauth_state_invalid:
    "Sesi autentikasi Google tidak valid atau sudah kedaluwarsa. Silakan coba lagi.",
  oauth_cancelled: "Proses masuk dengan Google dibatalkan.",
  oauth_not_configured:
    "Autentikasi Google belum dikonfigurasi. Silakan hubungi administrator.",
  oauth_failed: "Autentikasi Google gagal. Silakan coba lagi.",
};

interface FieldErrors {
  namaLengkap?: string;
  email?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthCard({
  defaultMode = "register",
  initialError,
}: AuthCardProps) {
  const [mode, setMode] = useState<"login" | "register">(defaultMode);
  const [email, setEmail] = useState("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState(() =>
    initialError
      ? OAUTH_ERROR_MESSAGES[initialError] ??
        "Autentikasi Google gagal. Silakan coba lagi."
      : "",
  );

  const isLogin = mode === "login";

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setSubmitError("");
  };

  const validateEmail = (errs: FieldErrors): void => {
    if (!email.trim()) {
      errs.email = "Email wajib diisi.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errs.email = "Format email tidak valid.";
    }
  };

  const validateRegister = (): boolean => {
    const errs: FieldErrors = {};

    if (!namaLengkap.trim()) {
      errs.namaLengkap = "Nama lengkap wajib diisi.";
    }

    validateEmail(errs);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateLogin = (): boolean => {
    const errs: FieldErrors = {};
    validateEmail(errs);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setErrors({});

    if (isLogin) {
      if (!validateLogin()) return;
    } else {
      if (!validateRegister()) return;
    }

    setIsLoading(true);
    const targetEmail = email.trim();

    try {
      if (isLogin) {
        await login({ email: targetEmail });
        toast.success(
          "Jika email terdaftar, tautan masuk telah dikirim ke email Anda.",
        );
        window.location.href = `/auth/check-email?email=${encodeURIComponent(
          targetEmail,
        )}&mode=login`;
      } else {
        const response = await register({
          fullName: namaLengkap.trim(),
          email: targetEmail,
        });
        toast.success(
          "Pendaftaran berhasil. Tautan verifikasi telah dikirim ke email Anda.",
        );
        window.location.href = `/auth/check-email?email=${encodeURIComponent(
          response.email,
        )}`;
      }
    } catch (error) {
      if (error instanceof AuthApiError) {
        if (!isLogin && error.status === 409) {
          setErrors((prev) => ({ ...prev, email: error.message }));
          toast.error(error.message);
        } else {
          setSubmitError(error.message);
          toast.error(error.message);
        }
      } else {
        setSubmitError("Koneksi ke server gagal. Silakan coba lagi.");
        toast.error("Koneksi ke server gagal. Silakan coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    const nextMode = isLogin ? "register" : "login";
    setMode(nextMode);
    setErrors({});
    setSubmitError("");

    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        nextMode === "login" ? "/auth?mode=login" : "/auth",
      );
    }
  };

  const handleGoogleAuth = () => {
    setSubmitError("");
    window.location.href = getGoogleAuthUrl(mode);
  };

  return (
    <div className="w-full max-w-5xl mt-8 mr-auto mb-8 ml-auto relative">
      {/* Outer circuit-style nodes with lines connected to card */}
      <div className="pointer-events-none hidden md:block absolute top-0 right-0 bottom-0 left-0">
        {/* Left upper node */}
        <div className="absolute left-4 top-1/4 flex items-center gap-2 text-neutral-700">
          <div className="h-px flex-1 bg-neutral-800 translate-x-2"></div>
          <div className="relative h-9 w-16 rounded-xl bg-neutral-900/80 shadow-[0_0_0_1px_rgba(82,82,91,0.4)] flex items-center justify-center">
            <div className="h-1 w-10 rounded-full bg-neutral-700"></div>
            <span className="absolute -left-1 h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)] animate-pulse" />
          </div>
          <div className="h-px w-12 bg-neutral-800" />
        </div>

        {/* Left bottom node */}
        <div className="absolute left-10 bottom-10 flex items-center gap-2 text-neutral-700">
          <div className="h-px flex-1 bg-neutral-800 translate-x-2"></div>
          <div className="relative h-9 w-20 rounded-xl bg-neutral-900/80 shadow-[0_0_0_1px_rgba(82,82,91,0.4)] flex items-center justify-center">
            <div className="flex gap-1">
              <span className="h-1 w-2 rounded bg-neutral-700" />
              <span className="h-1 w-2 rounded bg-neutral-700/60" />
              <span className="h-1 w-2 rounded bg-neutral-700/40" />
            </div>
            <span className="absolute -left-1 h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)] animate-pulse" />
          </div>
          <div className="h-px w-16 bg-neutral-800" />
        </div>

        {/* Right upper node */}
        <div className="absolute right-4 top-1/5 flex items-center gap-2 text-neutral-700">
          <div className="h-px w-16 bg-neutral-800" />
          <div className="relative h-9 w-20 rounded-xl bg-neutral-900/80 shadow-[0_0_0_1px_rgba(82,82,91,0.4)] flex items-center justify-center">
            <div className="flex gap-1">
              <span className="h-1 w-6 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)]" />
            </div>
            <span className="absolute -right-1 h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)] animate-pulse" />
          </div>
          <div className="h-px flex-1 bg-neutral-800 -translate-x-2" />
        </div>

        {/* Right bottom node */}
        <div className="absolute right-8 bottom-16 flex items-center gap-2 text-neutral-700">
          <div className="h-px w-10 bg-neutral-800" />
          <div className="relative h-9 w-16 rounded-xl bg-neutral-900/80 shadow-[0_0_0_1px_rgba(82,82,91,0.4)] flex items-center justify-center">
            <div className="h-1 w-8 rounded-full bg-neutral-700" />
            <span className="absolute -right-1 h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)] animate-pulse" />
          </div>
          <div className="h-px flex-1 bg-neutral-800 -translate-x-2" />
        </div>
      </div>

      {/* Card */}
      <div className="sm:px-10 sm:py-10 bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-800 max-w-md border-neutral-800 border rounded-3xl mr-auto ml-auto pt-8 pr-6 pb-8 pl-6 relative shadow-xl">
        {/* Top glow dots */}
        <div className="absolute left-10 top-5 hidden h-1.5 w-16 rounded-full bg-neutral-700/60 sm:block" />
        <div className="absolute right-10 top-5 hidden h-1.5 w-10 rounded-full bg-neutral-700/30 sm:block" />

        {/* Logo */}
        <div className="flex justify-center">
          <div className="flex bg-neutral-900 w-14 h-14 rounded-2xl relative shadow-[0_0_0_1px_rgba(82,82,91,0.7)] items-center justify-center">
            <div className="flex bg-neutral-950 w-10 h-10 rounded-2xl relative items-center justify-center">
              <Globe
                className="w-6 h-6 text-emerald-400"
                strokeWidth={1.5}
              />
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="mt-6 text-center">
          <h1 className="text-[22px] leading-tight tracking-tight font-semibold text-neutral-50">
            {isLogin ? "Masuk ke LokaGIS" : "Daftar LokaGIS"}
          </h1>
          <p className="mt-2 text-sm font-normal text-neutral-400">
            {isLogin ? (
              <>
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Daftar
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Masuk
                </button>
              </>
            )}
          </p>
          <p className="mt-1.5 text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
            {isLogin
              ? "Masukkan email Anda untuk menerima tautan masuk ke LokaGIS."
              : "Buat akun gratis untuk mengakses peta potensi pasar UMKM Kota Makassar."}
          </p>
        </div>

        {/* Submit-level error */}
        {submitError && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
            {submitError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {/* Nama Lengkap (register only) */}
          {!isLogin && (
            <div className="space-y-2">
              <label
                htmlFor="namaLengkap"
                className="block text-xs font-medium uppercase tracking-[0.16em] text-neutral-400"
              >
                Nama Lengkap
              </label>
              <div
                className={cn(
                  "flex items-center rounded-xl border bg-neutral-950/60 px-3 py-2.5 text-sm text-neutral-100 shadow-inner shadow-black/40 transition-colors",
                  errors.namaLengkap
                    ? "border-red-500/60 focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500/70"
                    : "border-neutral-800 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/70"
                )}
              >
                <User className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
                <input
                  id="namaLengkap"
                  type="text"
                  autoComplete="name"
                  value={namaLengkap}
                  onChange={(e) => {
                    setNamaLengkap(e.target.value);
                    clearFieldError("namaLengkap");
                  }}
                  placeholder="Nama lengkap"
                  required
                  className="ml-3 flex-1 bg-transparent text-sm font-normal text-neutral-100 placeholder:text-neutral-600 focus:outline-none"
                />
              </div>
              {errors.namaLengkap && (
                <p className="text-xs text-red-400 mt-1">{errors.namaLengkap}</p>
              )}
            </div>
          )}

          {/* Email */}
          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-[0.16em] text-neutral-400"
            >
              Email
            </label>
            <div
              className={cn(
                "flex items-center rounded-xl border bg-neutral-950/60 px-3 py-2.5 text-sm text-neutral-100 shadow-inner shadow-black/40 transition-colors",
                errors.email
                  ? "border-red-500/60 focus-within:border-red-500 focus-within:ring-1 focus-within:ring-red-500/70"
                  : "border-neutral-800 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/70"
              )}
            >
              <Mail className="h-4 w-4 text-neutral-500" strokeWidth={1.5} />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                placeholder="nama@email.com"
                required
                className="ml-3 flex-1 bg-transparent text-sm font-normal text-neutral-100 placeholder:text-neutral-600 focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-400 mt-1">{errors.email}</p>
            )}
          </div>

          {/* Primary button */}
          <button
            type="submit"
            disabled={isLoading}
            className={cn(
              "mt-2 inline-flex w-full items-center justify-center rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_14px_35px_rgba(16,185,129,0.55)] hover:bg-emerald-400 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500/80 transition disabled:opacity-60 disabled:cursor-not-allowed",
              isLoading && "gap-2"
            )}
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLoading
              ? "Memproses..."
              : isLogin
                ? "Kirim Magic Link"
                : "Lanjutkan dengan Email"}
          </button>

          {/* Free plan info block (register mode) */}
          {!isLogin && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] px-4 py-3">
              <p className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider mb-2">
                Paket Gratis mencakup:
              </p>
              <ul className="space-y-1">
                {[
                  "Akses peta potensi pasar",
                  "Visualisasi persebaran UMKM",
                  "Visualisasi kepadatan penduduk",
                  "Analisis berbasis prompt dengan batas penggunaan bulanan",
                  "Dashboard dasar",
                ].map((item) => (
                  <li
                    key={item}
                    className="text-[12px] text-neutral-400 flex items-start gap-1.5"
                  >
                    <span className="text-emerald-400 mt-0.5">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-neutral-500 mt-2">
                Tidak perlu kartu kredit. Batalkan kapan saja.
              </p>
            </div>
          )}

          {/* Upgrade note */}
          <p className="text-[11px] text-neutral-500 text-center">
            Anda dapat meningkatkan paket ke Pro kapan saja setelah masuk ke
            platform.
          </p>

          {/* Divider */}
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <div className="h-px flex-1 bg-neutral-800/80" />
            <span className="font-medium">ATAU</span>
            <div className="h-px flex-1 bg-neutral-800/80" />
          </div>

          {/* Social buttons — Google only */}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-sm font-medium text-neutral-200 hover:border-neutral-700 hover:bg-neutral-800 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 48 48"
              >
                <path
                  fill="#FFC107"
                  d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917"
                />
                <path
                  fill="#FF3D00"
                  d="m6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.9 11.9 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44"
                />
                <path
                  fill="#1976D2"
                  d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917"
                />
              </svg>
              Lanjutkan dengan Google
            </button>
          </div>

          {/* Footer legal text */}
          <p className="pt-1 text-[11px] leading-relaxed text-neutral-500 text-center">
            Dengan melanjutkan, Anda menyetujui{" "}
            <a
              href="#"
              className="font-medium text-neutral-200 hover:text-emerald-400"
            >
              Syarat Penggunaan
            </a>{" "}
            dan{" "}
            <a
              href="#"
              className="font-medium text-neutral-200 hover:text-emerald-400"
            >
              Kebijakan Privasi
            </a>{" "}
            LokaGIS.
          </p>
        </form>
      </div>
    </div>
  );
}
