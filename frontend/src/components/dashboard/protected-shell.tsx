"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AuthApiError,
  me,
  type AuthenticatedUser,
} from "@/lib/api/auth";
import {
  archiveLegacyBusinessProfile,
  syncLegacyBusinessProfile,
} from "@/lib/legacy-business-profile";

type ProtectedShellProps = {
  children: ReactNode;
  requireCompletedProfile?: boolean;
};

type AuthContextValue = {
  user: AuthenticatedUser;
  setUser: (user: AuthenticatedUser) => void;
  refreshUser: () => Promise<AuthenticatedUser>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuthUser(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthUser harus digunakan di dalam ProtectedShell");
  }
  return context;
}

export default function ProtectedShell({
  children,
  requireCompletedProfile = false,
}: ProtectedShellProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        const response = await me();

        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          if (params.get("newAccount") === "1") {
            archiveLegacyBusinessProfile();
            params.delete("newAccount");
            const query = params.toString();
            window.history.replaceState(
              {},
              "",
              `${window.location.pathname}${query ? `?${query}` : ""}`,
            );
          }
        }

        const { user: syncedUser } = await syncLegacyBusinessProfile(
          response.user,
        );

        if (!isMounted) return;

        if (requireCompletedProfile && !syncedUser.hasCompletedBusinessProfile) {
          router.replace("/dashboard/profil-usaha");
          return;
        }

        setUser(syncedUser);
      } catch (error) {
        if (!isMounted) return;

        if (!(error instanceof AuthApiError && error.status === 401)) {
          toast.error("Sesi login tidak valid. Silakan masuk lagi.");
        }
        router.replace("/auth?mode=login");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [router, requireCompletedProfile]);

  const refreshUser = useCallback(async () => {
    const response = await me();
    setUser(response.user);
    return response.user;
  }, []);

  const contextValue = useMemo(
    () => (user ? { user, setUser, refreshUser } : null),
    [user, refreshUser],
  );

  if (!user || !contextValue) {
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
    <AuthContext.Provider value={contextValue}>
      <div className="min-h-screen bg-[#070b11] text-white">
        <div className="fixed inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.12),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.1),transparent_24%),#070b11]" />
        <div className="fixed inset-0 -z-10 opacity-[0.025]" style={{ backgroundImage: "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 14px)" }} />
        {children}
      </div>
    </AuthContext.Provider>
  );
}
