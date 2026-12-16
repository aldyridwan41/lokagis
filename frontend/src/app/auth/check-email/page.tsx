import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthPageFrame from "@/components/auth-page-frame";
import CheckEmailCard from "@/components/check-email-card";

export const metadata: Metadata = {
  title: "Cek Email Anda | LokaGIS",
  robots: { index: false, follow: false },
};

interface CheckEmailPageProps {
  searchParams: Promise<{ email?: string }>;
}

export default async function CheckEmailPage({
  searchParams,
}: CheckEmailPageProps) {
  const { email } = await searchParams;

  if (!email || !email.includes("@")) {
    redirect("/auth?mode=login");
  }

  return (
    <AuthPageFrame>
      <CheckEmailCard email={email} />
    </AuthPageFrame>
  );
}
