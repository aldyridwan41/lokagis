import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthPageFrame from "@/components/auth-page-frame";
import CheckEmailCard from "@/components/check-email-card";

export const metadata: Metadata = {
  title: "Cek Email Anda | LokaGIS",
  robots: { index: false, follow: false },
};

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string; mode?: string }>;
}

export default async function CheckEmailPage({
  searchParams,
}: CheckEmailPageProps) {
  const { email, mode } = await searchParams;

  if (!email || !email.includes("@")) {
    redirect("/auth");
  }

  const initialMode = mode === "login" ? "login" : "register";

  return (
    <AuthPageFrame
      backHref={initialMode === "login" ? "/auth?mode=login" : "/auth"}
      backLabel={
        initialMode === "login" ? "Kembali ke Masuk" : "Kembali ke Daftar"
      }
    >
      <CheckEmailCard email={email} mode={initialMode} />
    </AuthPageFrame>
  );
}
