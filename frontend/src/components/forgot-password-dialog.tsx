"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AuthApiError, forgotPassword, resetPassword } from "@/lib/api/auth";

type Step = "email" | "reset" | "sent" | "success";

export default function ForgotPasswordDialog({ defaultEmail = "" }: { defaultEmail?: string }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(defaultEmail);
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open && defaultEmail) setEmail(defaultEmail);
  }, [defaultEmail, open]);

  const resetState = () => {
    setStep("email");
    setToken("");
    setPassword("");
    setConfirmation("");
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
      const result = await forgotPassword(email.trim());
      if (result.resetToken) {
        setToken(result.resetToken);
        setStep("reset");
      } else if (result.development) {
        setError("Email belum terdaftar pada server lokal ini.");
      } else {
        setStep("sent");
      }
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

  const handlePasswordSubmit = async (event: React.FormEvent) => {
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

    setLoading(true);
    try {
      await resetPassword(token, password);
      setStep("success");
      toast.success("Kata sandi berhasil diperbarui.");
    } catch (requestError) {
      setError(
        requestError instanceof AuthApiError
          ? requestError.message
          : "Kata sandi belum dapat diperbarui.",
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
            {step === "success" ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold tracking-tight text-white">
              {step === "email" && "Reset kata sandi"}
              {step === "reset" && "Buat kata sandi baru"}
              {step === "sent" && "Periksa email Anda"}
              {step === "success" && "Kata sandi diperbarui"}
            </DialogTitle>
            <DialogDescription className="leading-6 text-white/55">
              {step === "email" && "Masukkan email akun LokaGIS yang ingin dipulihkan."}
              {step === "reset" && `Akun ${email.trim()} ditemukan. Masukkan kata sandi baru.`}
              {step === "sent" && "Jika email terdaftar, instruksi reset akan dikirim melalui layanan email."}
              {step === "success" && "Silakan masuk kembali menggunakan kata sandi baru Anda."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {step === "email" && (
          <form onSubmit={handleEmailSubmit} className="space-y-4 px-6 pb-6">
            <label htmlFor="reset-email" className="block text-xs font-medium text-white/60">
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
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-emerald-950 transition-[transform,background-color] duration-150 hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1117] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Memeriksa akun..." : "Lanjutkan"}
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4 px-6 pb-6">
            <PasswordField id="new-password" label="Kata sandi baru" value={password} onChange={setPassword} autoFocus />
            <PasswordField id="confirm-new-password" label="Ulangi kata sandi baru" value={confirmation} onChange={setConfirmation} />
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-emerald-950 transition-[transform,background-color] duration-150 hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1117] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Menyimpan..." : "Simpan kata sandi baru"}
            </button>
          </form>
        )}

        {(step === "sent" || step === "success") && (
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

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoFocus = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-medium text-white/60">{label}</label>
      <div className="flex items-center rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 focus-within:border-emerald-400/60 focus-within:ring-2 focus-within:ring-emerald-400/15">
        <Lock className="h-4 w-4 shrink-0 text-white/35" />
        <input
          id={id}
          type="password"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          minLength={8}
          maxLength={128}
          required
          autoFocus={autoFocus}
          autoComplete="new-password"
          className="ml-3 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/25"
        />
      </div>
    </div>
  );
}
