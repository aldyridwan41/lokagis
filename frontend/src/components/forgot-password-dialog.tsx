"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AuthApiError, forgotPassword } from "@/lib/api/auth";

type Step = "email" | "sent";

export default function ForgotPasswordDialog({
  defaultEmail = "",
}: {
  defaultEmail?: string;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open || !defaultEmail) return;
    const timer = setTimeout(() => setEmail(defaultEmail), 0);
    return () => clearTimeout(timer);
  }, [defaultEmail, open]);

  const resetState = () => {
    setStep("email");
    setError("");
    setLoading(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) resetState();
  };

  const handleEmailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await forgotPassword(email.trim());
      setStep("sent");
    } catch (requestError) {
      setError(
        requestError instanceof AuthApiError
          ? requestError.message
          : "Permintaan reset belum dapat diproses.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-md text-xs font-medium text-neutral-400 transition-colors duration-150 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 active:scale-[0.97]"
        >
          Lupa?
        </button>
      </DialogTrigger>

      <DialogContent className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1117] p-0 text-white shadow-[0_24px_80px_rgba(0,0,0,0.55)] ring-0 sm:max-w-md">
        <div className="border-b border-white/8 px-6 pb-5 pt-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
            {step === "sent" ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <KeyRound className="h-5 w-5" />
            )}
          </div>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold tracking-tight text-white">
              {step === "email" ? "Reset kata sandi" : "Periksa email Anda"}
            </DialogTitle>
            <DialogDescription className="leading-6 text-white/55">
              {step === "email"
                ? "Masukkan email akun LokaGIS yang ingin dipulihkan. Kami akan mengirim tautan reset kata sandi."
                : "Jika email terdaftar, tautan reset kata sandi telah dikirim ke alamat tersebut. Tautan berlaku selama 15 menit dan hanya dapat digunakan sekali."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {step === "email" && (
          <form onSubmit={handleEmailSubmit} className="space-y-4 px-6 pb-6">
            <label
              htmlFor="reset-email"
              className="block text-xs font-medium text-white/60"
            >
              Email akun
            </label>
            <div className="flex items-center rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 focus-within:border-emerald-400/60 focus-within:ring-2 focus-within:ring-emerald-400/15">
              <Mail className="h-4 w-4 shrink-0 text-white/35" />
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@email.com"
                required
                autoFocus
                className="ml-3 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/25"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-emerald-950 transition-[transform,background-color] duration-150 hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1117] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Mengirim..." : "Kirim Tautan Reset"}
            </button>
          </form>
        )}

        {step === "sent" && (
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white transition-[transform,background-color,border-color] duration-150 hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 active:scale-[0.97]"
            >
              Kembali ke login
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
