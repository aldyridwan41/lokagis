"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import ProtectedShell from "@/components/dashboard/protected-shell";

interface LegacySectionRedirectProps {
  section: "alternatif" | "ranking";
  label: string;
}

export default function LegacySectionRedirect({
  section,
  label,
}: LegacySectionRedirectProps) {
  return (
    <ProtectedShell>
      <LegacySectionRedirectContent section={section} label={label} />
    </ProtectedShell>
  );
}

function LegacySectionRedirectContent({
  section,
  label,
}: LegacySectionRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/dashboard/peta#${section}`);
  }, [router, section]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070b11] px-6 text-white">
      <div className="text-center">
        <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-emerald-400" />
        <p className="text-sm text-white/65">
          Mengalihkan ke bagian {label} di halaman Peta Potensi Pasar...
        </p>
      </div>
    </div>
  );
}
