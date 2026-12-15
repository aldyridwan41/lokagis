"use client";

import { useEffect, useState } from "react";
import { Check, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ProfilToast() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    // Pengecekan agar toast tidak muncul berulang saat pindah menu di session yang sama
    const alreadyShown = sessionStorage.getItem("lokagis_profile_toast_shown");
    if (alreadyShown) return;

    // Status membaca data profil aktual, bukan hardcoded
    try {
      const saved = localStorage.getItem("lokagis_profil_usaha");
      let complete = false;

      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.belumMemilikiLokasi) {
          complete = true;
        } else if (
          parsed.namaUsaha &&
          parsed.namaUsaha.trim() !== "" &&
          parsed.alamatUsaha &&
          parsed.alamatUsaha.trim() !== "" &&
          parsed.kecamatanUsaha &&
          parsed.kecamatanUsaha.trim() !== ""
        ) {
          complete = true;
        }
      }

      setIsComplete(complete);
      setVisible(true);
      sessionStorage.setItem("lokagis_profile_toast_shown", "true");

      // Auto-dismiss beberapa detik lalu menghilang (4 detik)
      const timer = setTimeout(() => {
        setVisible(false);
      }, 4000);

      return () => clearTimeout(timer);
    } catch {
      setIsComplete(false);
      setVisible(true);
      sessionStorage.setItem("lokagis_profile_toast_shown", "true");

      const timer = setTimeout(() => {
        setVisible(false);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, []);

  if (!visible) return null;

  const handleLengkapi = () => {
    setVisible(false);
    sessionStorage.removeItem("lokagis_profile_toast_shown");
    router.push("/dashboard/profil-usaha");
  };

  return (
    <div className="fixed top-5 right-6 z-[100] transition-all duration-300 ease-out animate-in fade-in slide-in-from-top-3">
      {isComplete ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-[#0d141c]/95 px-4 py-3 text-xs font-medium text-emerald-300 shadow-2xl backdrop-blur-xl">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <span>✓ Profil Usaha sudah terisi</span>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-[#0d141c]/95 px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <AlertCircle className="h-3.5 w-3.5" />
            </div>
            <span className="text-amber-200">Profil Usaha belum lengkap</span>
          </div>
          <button
            type="button"
            onClick={handleLengkapi}
            className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04140e] hover:bg-emerald-400 transition-colors cursor-pointer shadow-md"
          >
            Lengkapi
          </button>
        </div>
      )}
    </div>
  );
}
