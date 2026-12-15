import Link from "next/link";
import { redirect } from "next/navigation";
import VerifyEmailCard from "@/components/verify-email-card";

interface VerifyEmailPageProps {
  searchParams: Promise<{ email?: string }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const { email } = await searchParams;

  if (!email || !email.includes("@")) {
    redirect("/auth?mode=login");
  }

  return (
    <>
      {/* Background */}
      <div className="fixed inset-0 -z-30 bg-[#050507]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050507_100%)] opacity-90 z-10" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/20 via-transparent to-[#050507] opacity-90 z-10" />
      </div>

      {/* Diagonal Texture */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 opacity-[0.02]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 12px)",
        }}
      />

      {/* Framed Grid Border */}
      <div className="fixed inset-3 md:inset-6 border border-white/5 pointer-events-none z-50">
        <div className="absolute -top-[1px] -left-[1px] w-4 h-4 border-t border-l border-white/30" />
        <div className="absolute -top-[1px] -right-[1px] w-4 h-4 border-t border-r border-white/30" />
        <div className="absolute -bottom-[1px] -left-[1px] w-4 h-4 border-b border-l border-white/30" />
        <div className="absolute -bottom-[1px] -right-[1px] w-4 h-4 border-b border-r border-white/30" />
        <div className="absolute top-1/2 left-0 w-2 h-[1px] bg-white/10" />
        <div className="absolute top-1/2 right-0 w-2 h-[1px] bg-white/10" />
        <div className="absolute bottom-0 left-1/2 w-[1px] h-2 bg-white/10" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between w-full px-6 py-6 md:px-16">
        <Link
          href="/auth?mode=login"
          className="flex items-center gap-2.5 text-white cursor-pointer group"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5 text-white/60 group-hover:text-white transition-colors"
          >
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
          <span className="font-medium tracking-wide text-sm text-white/60 group-hover:text-white transition-colors">
            Kembali ke Masuk
          </span>
        </Link>
        <span className="font-medium tracking-wide text-sm text-white/80">
          LokaGIS
        </span>
      </nav>

      {/* Verify Card */}
      <main className="relative z-10 flex items-center justify-center px-4 pb-16 -mt-8 min-h-[calc(100vh-5rem)]">
        <VerifyEmailCard email={email} />
      </main>
    </>
  );
}
