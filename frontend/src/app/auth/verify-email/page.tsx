import type { Metadata } from "next";
import AuthPageFrame from "@/components/auth-page-frame";
import MagicLinkConfirmCard from "@/components/magic-link-confirm-card";

export const metadata: Metadata = {
  title: "Verifikasi Email | LokaGIS",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <AuthPageFrame>
      <MagicLinkConfirmCard />
    </AuthPageFrame>
  );
}
