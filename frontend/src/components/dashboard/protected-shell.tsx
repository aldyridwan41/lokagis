"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthApiError, logout, me } from "@/lib/api/auth";

type ProtectedShellProps = {
  children: ReactNode;
};

export default function ProtectedShell({ children }: ProtectedShellProps) {
  const router = useRouter();
  const [authStatus, setAuthStatus] = useState<"checking" | "authenticated">("checking");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        await me();

        if (isMounted) {
          setAuthStatus("authenticated");
        }
      } catch (error) {
        if (error instanceof AuthApiError && error.status === 401) {
          router.replace("/auth?mode=login");
          return;
        }

        toast.error("Sesi login tidak valid. Silakan masuk lagi.");
        router.replace("/auth?mode=login");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      toast.success("Logout berhasil.");
    } catch (error) {
      const message =
        error instanceof AuthApiError ? error.message : "Gagal logout. Silakan coba lagi.";
      toast.error(message);
    } finally {
      router.replace("/auth?mode=login");
    }
  }, [router]);

  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b11] px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
          </div>
          <p className="text-sm text-white/70">Memeriksa sesi login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b11] text-white">
      <div className="fixed inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.12),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.1),transparent_24%),#070b11]" />
      <div className="fixed inset-0 -z-10 opacity-[0.025]" style={{ backgroundImage: "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 14px)" }} />
      {children}
    </div>
  );
}
