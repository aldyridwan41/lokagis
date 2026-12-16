"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Loader2,
  MailCheck,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, verifyMagicLink } from "@/lib/api/auth";
import { archiveLegacyBusinessProfile } from "@/lib/legacy-business-profile";

type LinkStatus =
  | "loading"
  | "confirm"
  | "verifying"
  | "success"
  | "expired"
  | "used"
  | "invalid";

export default function MagicLinkConfirmCard() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<LinkStatus>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [destination, setDestination] = useState("/dashboard/profil-usaha");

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
      setStatus("confirm");
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => {
      window.location.href = destination;
    }, 1500);
    return () => clearTimeout(timer);
  }, [status, destination]);

  const handleVerify = async () => {
    if (!token || status === "verifying") return;

    setStatus("verifying");
    setErrorMessage("");

    try {
      const response = await verifyMagicLink(token);
      archiveLegacyBusinessProfile();
      const nextPath = response.user.hasCompletedBusinessProfile
        ? "/dashboard"
        : "/dashboard/profil-usaha";
      setDestination(nextPath);
      setStatus("success");
      toast.success("Email berhasil diverifikasi.");
      window.history.replaceState(null, "", window.location.pathname);
    } catch (err) {
      if (err instanceof AuthApiError) {
        if (
          err.code === "MAGIC_LINK_EXPIRED" ||
          err.message.toLowerCase().includes("kedaluwarsa")
        ) {
          setStatus("expired");
        } else if (
          err.code === "MAGIC_LINK_USED" ||
          err.message.toLowerCase().includes("sudah digunakan")
        ) {
          setStatus("used");
        } else {
          setStatus("invalid");
        }
        setErrorMessage(err.message);
        toast.error(err.message);
      } else {
        setStatus("invalid");
        setErrorMessage("Verifikasi email gagal. Silakan coba lagi.");
        toast.error("Verifikasi email gagal. Silakan coba lagi.");
      }
    }
  };

  if (status === "loading") {
    return (
      <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-neutral-900 p-10 text-center shadow-xl">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-emerald-400" />
        <p className="mt-4 text-sm text-neutral-400">
          Memeriksa tautan verifikasi...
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
          Verifikasi Berhasil
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          Email Anda telah diverifikasi. Anda akan diarahkan ke halaman
          berikutnya secara otomatis.
        </p>
        <a
          href={destination}
          className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 transition hover:bg-emerald-400"
        >
          {destination === "/dashboard"
            ? "Lanjut ke Dashboard"
            : "Lanjut ke Profil Usaha"}
        </a>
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
        ? "Tautan verifikasi ini sudah kedaluwarsa. Masuk untuk meminta tautan verifikasi baru."
        : status === "used"
          ? "Tautan verifikasi ini sudah pernah digunakan. Silakan masuk ke akun Anda."
          : "Tautan verifikasi tidak valid. Periksa kembali email yang Anda terima.";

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
          {errorMessage || defaultMessage}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
          Masuk menggunakan email dan kata sandi Anda untuk mendapatkan tautan
          verifikasi baru.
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
            <MailCheck className="h-6 w-6 text-emerald-400" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      <div className="mt-6 text-center">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-neutral-50">
          Konfirmasi Verifikasi Email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          Tekan tombol di bawah ini untuk memverifikasi alamat email Anda dan
          melanjutkan ke pengaturan Profil Usaha.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] px-4 py-3 text-center text-xs text-emerald-300">
        Tautan ini hanya dapat digunakan sekali dan berlaku selama 15 menit.
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
          {errorMessage}
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleVerify()}
        disabled={status === "verifying"}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-neutral-900 shadow-[0_14px_35px_rgba(16,185,129,0.45)] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "verifying" && <Loader2 className="h-4 w-4 animate-spin" />}
        {status === "verifying" ? "Memverifikasi..." : "Verifikasi Email"}
      </button>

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
