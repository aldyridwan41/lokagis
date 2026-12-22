"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { LokaGisLogo } from "@/components/brand/lokagis-logo";
import { archiveLegacyBusinessProfile } from "@/lib/legacy-business-profile";
import {
  checkExistingSession,
  clearMagicLinkMemory,
  extractMagicLinkTokenAndClearFragment,
  verifyPendingMagicLink,
  type MagicLinkFailureKind,
  type MagicLinkVerificationOutcome,
} from "@/lib/magic-link-verification";

type VerifyPhase = "verifying" | "success" | "error";

const ERROR_TITLES: Record<MagicLinkFailureKind, string> = {
  expired: "Tautan Sudah Kedaluwarsa",
  used: "Tautan Sudah Digunakan",
  invalid: "Tautan Tidak Valid",
  network: "Koneksi Terputus",
  rate_limited: "Terlalu Banyak Percobaan",
};

const ERROR_FALLBACK_MESSAGES: Record<MagicLinkFailureKind, string> = {
  expired:
    "Tautan verifikasi sudah kedaluwarsa. Silakan minta tautan baru untuk melanjutkan.",
  used: "Tautan verifikasi sudah pernah digunakan. Silakan minta tautan baru.",
  invalid:
    "Tautan verifikasi tidak valid atau tidak ditemukan. Silakan minta tautan baru.",
  network:
    "Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.",
  rate_limited:
    "Terlalu banyak percobaan verifikasi. Silakan coba lagi beberapa saat lagi.",
};

const primaryButtonClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#23262b] px-4 text-sm font-semibold text-white transition-colors hover:border-white/20 hover:bg-[#2b2f35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

export default function MagicLinkConfirmCard() {
  const router = useRouter();
  const [phase, setPhase] = useState<VerifyPhase>("verifying");
  const [failureKind, setFailureKind] = useState<MagicLinkFailureKind>("invalid");
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    "Verifikasi berhasil. Mengalihkan ke Dashboard...",
  );

  const applyOutcome = useCallback(
    async (
      outcome: MagicLinkVerificationOutcome,
      isActive: () => boolean,
    ) => {
      if (!outcome.ok) {
        if (!isActive()) return;

        if (outcome.kind === "network") {
          setFailureKind("network");
          setMessage(outcome.message);
          setPhase("error");
          return;
        }

        const session = await checkExistingSession();
        if (!isActive()) return;

        if (session.authenticated) {
          setSuccessMessage(
            "Sesi Anda sudah aktif. Mengalihkan ke Dashboard...",
          );
          setPhase("success");
          return;
        }

        setFailureKind(outcome.kind);
        setMessage(
          outcome.message || ERROR_FALLBACK_MESSAGES[outcome.kind],
        );
        setPhase("error");
        return;
      }

      if (!isActive()) return;
      archiveLegacyBusinessProfile();
      setSuccessMessage("Verifikasi berhasil. Mengalihkan ke Dashboard...");
      setPhase("success");
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const isActive = () => active;

    const token = extractMagicLinkTokenAndClearFragment();

    if (token) {
      const verification = verifyPendingMagicLink();
      if (verification) {
        void verification.then((outcome) => applyOutcome(outcome, isActive));
      }
    } else {
      void checkExistingSession().then(({ authenticated, networkError }) => {
        if (!isActive()) return;

        if (authenticated) {
          setSuccessMessage(
            "Sesi Anda sudah aktif. Mengalihkan ke Dashboard...",
          );
          setPhase("success");
          return;
        }

        if (networkError) {
          setFailureKind("network");
          setMessage(ERROR_FALLBACK_MESSAGES.network);
          setPhase("error");
          return;
        }

        setFailureKind("invalid");
        setMessage(
          "Tautan verifikasi tidak ditemukan pada alamat ini. Silakan minta tautan baru.",
        );
        setPhase("error");
      });
    }

    return () => {
      active = false;
    };
  }, [applyOutcome]);

  useEffect(() => {
    let active = true;

    const handleHashChange = () => {
      const token = extractMagicLinkTokenAndClearFragment();
      if (!token) return;

      setMessage("");
      setPhase("verifying");
      const verification = verifyPendingMagicLink();
      if (verification) {
        void verification.then((outcome) =>
          applyOutcome(outcome, () => active),
        );
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => {
      active = false;
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [applyOutcome]);

  useEffect(() => {
    if (phase !== "success") return;
    clearMagicLinkMemory();
    router.replace("/dashboard");
  }, [phase, router]);

  const handleRetry = () => {
    const verification = verifyPendingMagicLink({ forceRetry: true });
    if (!verification) {
      setFailureKind("invalid");
      setMessage(
        "Tautan verifikasi tidak lagi tersedia di memori. Silakan minta tautan baru.",
      );
      setPhase("error");
      return;
    }

    setMessage("");
    setPhase("verifying");
    void verification.then((outcome) =>
      applyOutcome(outcome, () => true),
    );
  };

  if (phase === "verifying") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-[440px] rounded-[28px] border border-white/[0.08] bg-[#121416] px-6 py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-10 sm:py-12"
      >
        <div className="flex justify-center">
          <LokaGisLogo
            size="md"
            showSubtext={false}
            variant="full"
            className="justify-center"
          />
        </div>
        <div className="mx-auto mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-tight text-white">
          Memverifikasi akun...
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
          Mohon tunggu. Kami sedang memverifikasi tautan Anda dengan aman dan
          menyiapkan sesi LokaGIS.
        </p>
        <p className="mx-auto mt-5 max-w-xs rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-xs leading-relaxed text-zinc-500">
          Jangan tutup halaman ini. Tautan hanya dapat digunakan sekali dan
          berlaku selama 15 menit.
        </p>
      </div>
    );
  }

  if (phase === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-[440px] rounded-[28px] border border-white/[0.08] bg-[#121416] px-6 py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-10 sm:py-12"
      >
        <div className="flex justify-center">
          <LokaGisLogo
            size="md"
            showSubtext={false}
            variant="full"
            className="justify-center"
          />
        </div>
        <div className="mx-auto mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-tight text-white">
          Verifikasi Berhasil
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
          {successMessage}
        </p>
        <div className="mx-auto mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-2.5 text-xs text-zinc-400">
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-emerald-300"
            aria-hidden="true"
          />
          Mengarahkan ke Dashboard...
        </div>
      </div>
    );
  }

  const errorTitle = ERROR_TITLES[failureKind];
  const errorMessage = message || ERROR_FALLBACK_MESSAGES[failureKind];
  const isNetworkError = failureKind === "network";

  return (
    <div
      role="alert"
      className="w-full max-w-[440px] rounded-[28px] border border-white/[0.08] bg-[#121416] px-6 py-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-10 sm:py-12"
    >
      <div className="flex justify-center">
        <LokaGisLogo
          size="md"
          showSubtext={false}
          variant="full"
          className="justify-center"
        />
      </div>
      <div
        className={`mx-auto mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border ${
          failureKind === "expired" || failureKind === "rate_limited"
            ? "border-amber-400/25 bg-amber-400/10 text-amber-300"
            : "border-rose-400/25 bg-rose-400/10 text-rose-300"
        }`}
      >
        {failureKind === "expired" ? (
          <Clock3 className="h-7 w-7" aria-hidden="true" />
        ) : failureKind === "network" ? (
          <RefreshCw className="h-7 w-7" aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        )}
      </div>
      <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-tight text-white">
        {errorTitle}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
        {errorMessage}
      </p>
      <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-zinc-500">
        {isNetworkError
          ? "Tautan Anda tetap tersimpan sementara di memori halaman ini. Coba lagi atau minta tautan baru."
          : "Demi keamanan, setiap tautan hanya dapat digunakan sekali. Minta tautan baru untuk melanjutkan."}
      </p>

      <div className="mt-7 space-y-3">
        {isNetworkError && (
          <button
            type="button"
            onClick={handleRetry}
            className={primaryButtonClass}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba Lagi
          </button>
        )}
        <Link
          href="/auth?mode=login"
          className={`${primaryButtonClass} no-underline`}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Minta Tautan Baru
        </Link>
        {!isNetworkError && (
          <Link
            href="/auth"
            className="inline-flex items-center justify-center text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-300"
          >
            Kembali ke halaman daftar
          </Link>
        )}
      </div>
    </div>
  );
}
