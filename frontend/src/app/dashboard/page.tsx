"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenText,
  Building2,
  Database,
  ExternalLink,
  Info,
  Loader2,
  Map,
  MapPin,
  MapPinned,
  Route,
  Scale,
  Store,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import AppSidebar from "@/components/dashboard/app-sidebar";
import ProtectedShell, { useAuthUser } from "@/components/dashboard/protected-shell";
import { logout } from "@/lib/api/auth";

// Snapshot resmi BPS Kota Makassar, tahun data 2025. Jangan disebut real-time.
// BPS menerbitkan tabel yang bersumber dari Dukcapil Kota Makassar.
const BPS_PENDUDUK_2025_URL =
  "https://makassarkota.bps.go.id/id/statistics-table/3/V1ZSbFRUY3lTbFpEYTNsVWNGcDZjek53YkhsNFFUMDkjMw%3D%3D/jumlah-penduduk--laju-pertumbuhan-penduduk--distribusi-persentase-penduduk--kepadatan-penduduk--rasio-jenis-kelamin-penduduk-menurut-kecamatan-di-kota-makassar--2010.html";

interface Statistic {
  label: string;
  value: string;
  unit: string;
  source: string;
  period: string;
  icon: LucideIcon;
  sourceUrl?: string;
  pending?: boolean;
}

const statistics: Statistic[] = [
  {
    label: "Jumlah Penduduk",
    value: "1.485.077",
    unit: "jiwa",
    period: "Tahun data 2025",
    source: "BPS Kota Makassar (sumber data: Dukcapil)",
    sourceUrl: BPS_PENDUDUK_2025_URL,
    icon: UsersRound,
  },
  {
    label: "Kepadatan Penduduk",
    value: "8.362",
    unit: "jiwa/km²",
    period: "Tahun data 2025",
    source: "BPS Kota Makassar (sumber data: Dukcapil)",
    sourceUrl: BPS_PENDUDUK_2025_URL,
    icon: Building2,
  },
  {
    label: "UMKM Kuliner Terdata",
    value: "—",
    unit: "Jumlah belum diverifikasi",
    period: "Menunggu dataset penelitian",
    source: "Rencana sumber: Dinas Koperasi dan UKM Makassar",
    icon: Store,
    pending: true,
  },
  {
    label: "Jumlah Kecamatan",
    value: "15",
    unit: "kecamatan",
    period: "Cakupan penelitian",
    source: "Wilayah analisis LokaGIS, Kota Makassar",
    icon: MapPinned,
  },
];

function StatisticCard({ item }: { item: Statistic }) {
  const Icon = item.icon;

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[#101923] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] transition-colors hover:border-emerald-500/25">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-white/75">{item.label}</p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/[0.07] text-emerald-300">
          <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
      </div>
      <div className="mt-5">
        <p className="text-3xl font-bold tracking-tight text-white sm:text-[32px]">
          {item.value}
        </p>
        <p className="mt-1 text-xs text-white/55">{item.unit}</p>
      </div>
      <div className="mt-auto border-t border-white/[0.07] pt-4">
        <p className="text-[11px] text-white/50">{item.period}</p>
        {item.sourceUrl ? (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-start gap-1.5 text-[11px] leading-4 text-emerald-300 hover:text-emerald-200"
            aria-label={"Lihat sumber " + item.label + " di BPS Kota Makassar"}
          >
            <span>{item.source}</span>
            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <p className="mt-1.5 text-[11px] leading-4 text-white/45">{item.source}</p>
        )}
      </div>
      {item.pending && (
        <span className="mt-3 inline-flex w-fit rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2.5 py-1 text-[10px] font-medium text-amber-200">
          Belum tersedia
        </span>
      )}
    </article>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
  cta,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col gap-3 rounded-2xl border border-white/10 bg-[#101923] p-5 text-white transition-colors hover:border-emerald-500/30 hover:bg-[#12211f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="text-base font-semibold">{title}</span>
      <span className="text-sm leading-6 text-white/55">{description}</span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-emerald-300 group-hover:text-emerald-200">
        {cta}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
}

function DashboardHomeContent() {
  const router = useRouter();
  const { user } = useAuthUser();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const profile = user.businessProfile;
  const kecamatanUsaha =
    profile && !profile.belumMemilikiLokasi && profile.kecamatanUsaha.trim()
      ? profile.kecamatanUsaha.trim()
      : null;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("Berhasil keluar.");
    } catch {
      toast.error("Gagal keluar. Silakan periksa koneksi.");
    } finally {
      router.replace("/auth?mode=login");
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#070b11] text-white lg:flex-row">
      <AppSidebar
        activeTab="dashboard"
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />

      <main className="min-w-0 flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
              Beranda / Dashboard
            </p>
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/65">
              Paket {user.plan?.toLowerCase() === "pro" ? "Pro" : "Free"}
            </span>
          </div>

          <header className="overflow-hidden rounded-3xl border border-emerald-500/15 bg-[radial-gradient(circle_at_95%_10%,rgba(16,185,129,0.13),transparent_45%),linear-gradient(135deg,#11201d,#0d1420)] px-5 py-7 sm:px-8 sm:py-9">
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-medium tracking-wide text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Informasi Potensi Pasar Makassar
            </p>
            <h1 className="max-w-4xl break-words text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              Selamat datang, {user.fullName?.trim() || "Pengguna"}!
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/65 sm:text-base">
              Kenali kondisi wilayah, pahami indikator potensi pasar, dan temukan informasi
              yang dapat menjadi bahan pertimbangan bagi usaha kulinermu di Kota Makassar.
            </p>
          </header>

          <section aria-labelledby="statistik-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="statistik-heading" className="text-xl font-semibold tracking-tight">
                  Sekilas Kota Makassar
                </h2>
                <p className="mt-1 text-sm text-white/50">
                  Gambaran umum kota dengan sumber dan periode data yang jelas.
                </p>
              </div>
              <p className="inline-flex items-center gap-2 text-xs text-white/45">
                <Database className="h-4 w-4" aria-hidden="true" />
                Statistik bukan data real-time
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statistics.map((item) => (
                <StatisticCard key={item.label} item={item} />
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-5" aria-label="Informasi LokaGIS dan wilayah usaha">
            <article className="rounded-2xl border border-white/10 bg-[#101923] p-5 sm:p-6 lg:col-span-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                  <BookOpenText className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-lg font-semibold">Mengenal LokaGIS</h2>
              </div>
              <p className="mt-4 text-sm leading-7 text-white/70">
                LokaGIS adalah WebGIS untuk membantu pelaku UMKM kuliner memahami
                perbedaan potensi pasar relatif di 15 kecamatan Kota Makassar.
                Informasi disajikan melalui peta dan analisis empat indikator:
                kepadatan penduduk, titik aktivitas masyarakat, persebaran
                usaha kuliner sejenis, serta aksesibilitas wilayah.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Penduduk", "Titik aktivitas (POI)", "Usaha kuliner", "Jaringan jalan"].map((label) => (
                  <span key={label} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/60">
                    {label}
                  </span>
                ))}
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/[0.03] px-3 py-3 text-xs leading-5 text-white/55">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                Hasil LokaGIS merupakan bahan pertimbangan awal, bukan prediksi omzet
                atau jaminan keberhasilan usaha.
              </p>
            </article>

            <article className="flex flex-col rounded-2xl border border-white/10 bg-[#101923] p-5 sm:p-6 lg:col-span-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-lg font-semibold">Wilayah Usaha Anda</h2>
              </div>
              <p className="mt-4 text-xs text-white/50">Berdasarkan Profil Usaha</p>
              <p className="mt-1 text-xl font-semibold text-white">
                {kecamatanUsaha ? "Kecamatan " + kecamatanUsaha : "Belum memiliki lokasi usaha"}
              </p>
              <p className="mt-3 text-sm leading-6 text-white/60">
                {kecamatanUsaha
                  ? "Jelajahi peta untuk melihat indikator wilayah ini. Skor dan kesimpulan pasar ditampilkan ketika data analisis sudah tervalidasi."
                  : "Kamu tetap bisa menjelajahi peta dan mempelajari kecamatan sebelum menentukan lokasi usaha."}
              </p>
              <div className="mt-auto flex flex-wrap gap-3 pt-5">
                <Link
                  href="/dashboard/peta#peta"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#062017] transition hover:bg-emerald-400"
                >
                  Buka Peta
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/profil-usaha"
                  className="inline-flex items-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/75 transition hover:border-white/30 hover:text-white"
                >
                  Lihat Profil Usaha
                </Link>
              </div>
            </article>
          </section>

          <section aria-labelledby="mulai-heading" className="space-y-4">
            <div>
              <h2 id="mulai-heading" className="text-xl font-semibold tracking-tight">
                Mulai Jelajahi LokaGIS
              </h2>
              <p className="mt-1 text-sm text-white/50">
                Pilih langkah berikutnya sesuai informasi yang ingin kamu pelajari.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <QuickAction
                href="/dashboard/peta#peta"
                icon={Map}
                title="Peta Potensi Pasar"
                description="Lihat sebaran potensi pasar antarwilayah, ubah lapisan indikator, dan periksa detail kecamatan."
                cta="Jelajahi Peta"
              />
              <QuickAction
                href="/dashboard/peta#bandingkan"
                icon={Scale}
                title="Bandingkan Kecamatan"
                description="Lihat perbedaan kondisi indikator antara dua kecamatan sebelum mempelajari wilayah lebih lanjut."
                cta="Bandingkan Wilayah"
              />
            </div>
          </section>

          <section aria-label="Keterangan data spasial" className="rounded-2xl border border-white/[0.08] bg-[#0c141d] px-5 py-4">
            <div className="flex flex-col gap-3 text-xs leading-5 text-white/50 md:flex-row md:gap-6">
              <p className="flex flex-1 items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/75" aria-hidden="true" />
                POI mencakup kategori seperti sekolah, pasar, perkantoran, fasilitas kesehatan,
                dan tempat ibadah. Jumlah titik belum ditampilkan sebelum data diverifikasi.
              </p>
              <p className="flex flex-1 items-start gap-2">
                <Route className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400/75" aria-hidden="true" />
                Aksesibilitas ditinjau melalui kepadatan jaringan jalan per kecamatan.
                Nilai agregat tidak ditampilkan sebelum hasil pengolahan tersedia.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function DashboardHomePage() {
  return (
    <ProtectedShell requireCompletedProfile>
      <DashboardHomeContent />
    </ProtectedShell>
  );
}
