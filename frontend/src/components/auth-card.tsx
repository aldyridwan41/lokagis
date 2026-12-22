"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LokaGisLogo } from "@/components/brand/lokagis-logo";
import { AuthApiError, getGoogleAuthUrl, login, register } from "@/lib/api/auth";
import { cn } from "@/lib/utils";

interface AuthCardProps {
  defaultMode?: "login" | "register";
  initialError?: string;
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_account_exists:
    "Email Google ini sudah terdaftar sebagai akun email di LokaGIS. Demi keamanan, akun tidak digabungkan otomatis. Silakan masuk menggunakan tautan email yang dikirim ke alamat tersebut.",
  google_email_not_verified:
    "Email akun Google Anda belum terverifikasi, sehingga proses masuk tidak dapat dilanjutkan.",
  oauth_state_invalid:
    "Sesi autentikasi Google tidak valid atau sudah kedaluwarsa. Silakan coba lagi.",
  oauth_cancelled: "Proses masuk dengan Google dibatalkan.",
  oauth_not_configured:
    "Autentikasi Google belum dikonfigurasi. Silakan gunakan tautan email untuk melanjutkan.",
  oauth_failed: "Autentikasi Google gagal. Silakan coba lagi.",
};

interface FieldErrors {
  namaLengkap?: string;
  email?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "h-12 w-full rounded-xl border border-white/[0.08] bg-[#181a1d] px-4 text-sm text-white placeholder:text-zinc-600 transition-colors focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#23262b] px-4 text-sm font-semibold text-white transition-colors hover:border-white/20 hover:bg-[#2b2f35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

export default function AuthCard({
  defaultMode = "register",
  initialError,
}: AuthCardProps) {
  const router = useRouter();
  const mode = defaultMode;
  const isLogin = mode === "login";

  const [email, setEmail] = useState("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState(() =>
    initialError
      ? (OAUTH_ERROR_MESSAGES[initialError] ??
        "Autentikasi Google gagal. Silakan coba lagi.")
      : "",
  );

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setSubmitError("");
  };

  const validateEmail = (errs: FieldErrors): void => {
    const trimmed = email.trim();
    if (!trimmed) {
      errs.email = "Email wajib diisi.";
    } else if (!EMAIL_REGEX.test(trimmed)) {
      errs.email = "Format email tidak valid.";
    }
  };

  const validateForm = (): boolean => {
    const errs: FieldErrors = {};

    if (!isLogin && !namaLengkap.trim()) {
      errs.namaLengkap = "Nama lengkap wajib diisi.";
    }
    validateEmail(errs);

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");

    if (!validateForm()) return;

    setIsLoading(true);
    const targetEmail = email.trim();

    try {
      if (isLogin) {
        const response = await login({ email: targetEmail });
        toast.success(response.message);
        router.push(
          `/auth/check-email?email=${encodeURIComponent(targetEmail)}&mode=login`,
        );
      } else {
        const response = await register({
          fullName: namaLengkap.trim(),
          email: targetEmail,
        });
        toast.success(
          "Tautan verifikasi telah dikirim. Silakan cek email Anda.",
        );
        router.push(
          `/auth/check-email?email=${encodeURIComponent(response.email)}`,
        );
      }
    } catch (error) {
      if (error instanceof AuthApiError) {
        setSubmitError(error.message);
      } else {
        setSubmitError("Koneksi ke server gagal. Silakan coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = () => {
    setSubmitError("");
    window.location.assign(getGoogleAuthUrl(mode));
  };

  return (
    <div className="relative w-full max-w-[440px]">
      <div className="pointer-events-none absolute -inset-px rounded-[30px] bg-gradient-to-b from-emerald-400/15 via-transparent to-transparent" />
      <div className="relative rounded-[28px] border border-white/[0.08] bg-[#121416] px-6 py-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-10 sm:py-10">
        <div className="flex justify-center">
          <LokaGisLogo
            size="md"
            showSubtext={false}
            variant="full"
            className="justify-center"
          />
        </div>

        <div className="mt-6 text-center">
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[30px]">
            {isLogin ? "Selamat Datang Kembali" : "Buat Akun LokaGIS"}
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
            {isLogin
              ? "Masuk ke ruang kerja LokaGIS Anda untuk melanjutkan."
              : "Isi data berikut untuk mulai menggunakan LokaGIS."}
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-400/25 bg-rose-400/[0.08] px-4 py-3 text-sm leading-relaxed text-rose-200"
          >
            {submitError}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isLoading}
          className="mt-7 space-y-4"
        >
          {!isLogin && (
            <div className="space-y-2">
              <label
                htmlFor="namaLengkap"
                className="block text-sm font-medium text-zinc-200"
              >
                Nama lengkap
              </label>
              <input
                id="namaLengkap"
                name="namaLengkap"
                type="text"
                autoComplete="name"
                value={namaLengkap}
                onChange={(event) => {
                  setNamaLengkap(event.target.value);
                  clearFieldError("namaLengkap");
                }}
                placeholder="Masukkan nama lengkap"
                maxLength={100}
                required
                disabled={isLoading}
                aria-invalid={Boolean(errors.namaLengkap)}
                aria-describedby={
                  errors.namaLengkap ? "namaLengkap-error" : undefined
                }
                className={cn(
                  inputClass,
                  errors.namaLengkap &&
                    "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/15",
                )}
              />
              {errors.namaLengkap && (
                <p
                  id="namaLengkap-error"
                  role="alert"
                  className="text-xs text-rose-300"
                >
                  {errors.namaLengkap}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-zinc-200"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              placeholder="Masukkan alamat email"
              maxLength={254}
              required
              disabled={isLoading}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={cn(
                inputClass,
                errors.email &&
                  "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/15",
              )}
            />
            {errors.email && (
              <p
                id="email-error"
                role="alert"
                className="text-xs text-rose-300"
              >
                {errors.email}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={cn(buttonClass, "mt-1")}
          >
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {isLoading ? "Mengirim tautan..." : "Lanjutkan dengan Email"}
          </button>

          <div className="flex items-center gap-4 py-1 text-xs text-zinc-500">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span>atau</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className={buttonClass}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 48 48"
              aria-hidden="true"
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

          <p className="pt-1 text-center text-sm text-zinc-400">
            {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
            <Link
              href={isLogin ? "/auth" : "/auth?mode=login"}
              className="font-medium text-emerald-300 transition-colors hover:text-emerald-200"
            >
              {isLogin ? "Daftar" : "Masuk"}
            </Link>
          </p>

          <p className="text-center text-[11px] leading-relaxed text-zinc-500">
            {isLogin
              ? "Jika email terdaftar, kami akan mengirim tautan masuk sekali pakai yang berlaku 15 menit."
              : "Kami akan mengirim tautan aman sekali pakai yang berlaku 15 menit ke email Anda."}
          </p>
        </form>
      </div>
    </div>
  );
}
