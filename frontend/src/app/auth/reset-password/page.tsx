import type { Metadata } from "next";
import AuthPageFrame from "@/components/auth-page-frame";
import ResetPasswordCard from "@/components/reset-password-card";

export const metadata: Metadata = {
  title: "Reset Kata Sandi | LokaGIS",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthPageFrame>
      <ResetPasswordCard />
    </AuthPageFrame>
  );
}
