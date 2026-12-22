import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthPageFrame from "@/components/auth-page-frame";
import CheckEmailCard from "@/components/check-email-card";

export const metadata: Metadata = {
  title: "Cek Email Anda | LokaGIS",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string; mode?: string }>;
}

export default async function CheckEmailPage({
  searchParams,
}: CheckEmailPageProps) {
  const { email, mode } = await searchParams;
  const initialMode = mode === "login" ? "login" : "register";
  const targetEmail = email?.trim() ?? "";

  if (!targetEmail || !EMAIL_REGEX.test(targetEmail)) {
    redirect(initialMode === "login" ? "/auth?mode=login" : "/auth");
  }

  return (
    <AuthPageFrame>
      <CheckEmailCard email={targetEmail} mode={initialMode} />
    </AuthPageFrame>
  );
}
