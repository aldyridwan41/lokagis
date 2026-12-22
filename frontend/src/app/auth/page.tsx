import type { Metadata } from "next";
import AuthPageFrame from "@/components/auth-page-frame";
import AuthCard from "@/components/auth-card";

export const metadata: Metadata = {
  title: "Masuk atau Daftar | LokaGIS",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

interface AuthPageProps {
  searchParams: Promise<{ mode?: string; error?: string }>;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const { mode, error } = await searchParams;
  const defaultMode = mode === "login" ? "login" : "register";

  return (
    <AuthPageFrame>
      <AuthCard
        key={`${defaultMode}-${error ?? ""}`}
        defaultMode={defaultMode}
        initialError={error}
      />
    </AuthPageFrame>
  );
}
