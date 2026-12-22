"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Database,
  ExternalLink,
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
import NavbarAIAgent from "@/components/dashboard/floating-ai-agent";
import ProtectedShell, { useAuthUser } from "@/components/dashboard/protected-shell";
import { logout } from "@/lib/api/auth";
import { clearFocusSelection } from "@/lib/focus-wilayah";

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
    source: "BPS Kota Makassar (Dukcapil)",
    sourceUrl: BPS_PENDUDUK_2025_URL,
    icon: UsersRound,
  },
  {
    label: "Kepadatan Penduduk",
    value: "8.362",
    unit: "jiwa/km²",
    period: "Tahun data 2025",
    source: "BPS Kota Makassar (Dukcapil)",
    sourceUrl: BPS_PENDUDUK_2025_URL,
    icon: Building2,
  },
  {
    label: "UMKM Kuliner Terdata",
    value: "-",
    unit: "Belum diverifikasi",
    period: "Menunggu dataset penelitian",
    source: "Rencana: Dinas Koperasi dan UKM Makassar",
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

function SectionHeading({
  id,
  title,
  description,
  meta,
}: {
  id: string;
  title: string;
  description?: string;
  meta?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h2
          id={id}
          className="text-lg font-semibold tracking-tight text-white sm:text-xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-400">
            {description}
          </p>
        )}
      </div>
      {meta}
    </div>
  );
}

function StatisticCard({ item }: { item: Statistic }) {
  const Icon = item.icon;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-white/[0.07] bg-[#0d1621] p-6 shadow-[0_1px_0_rgba(255,255,255,0.025)_inset] transition-colors hover:border-white/[0.14]">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[15px] font-medium leading-6 text-slate-300">
          {item.label}
        </p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/[0.08] text-emerald-300">
          <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="text-[36px] font-semibold leading-none tracking-tight text-white tabular-nums sm:text-[38px]">
          {item.value}
        </p>
        <p
          className={
            item.pending
              ? "text-sm leading-5 text-amber-200/80"
              : "text-sm leading-5 text-slate-400"
          }
        >
          {item.unit}
        </p>
      </div>

      <div className="mt-auto pt-5">
        <div className="border-t border-white/[0.06] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs leading-5">
            <span className="text-slate-400">{item.period}</span>
            {item.sourceUrl ? (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-300/85 transition-colors hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                aria-label={"Lihat sumber " + item.label + " di BPS Kota Makassar"}
              >
                <span>{item.source}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-slate-400">{item.source}</span>
            )}
          </div>
        </div>
      </div>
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
      className="group flex h-full min-w-0 flex-col rounded-2xl border border-white/[0.07] bg-[#0d1621] p-6 text-white shadow-[0_1px_0_rgba(255,255,255,0.025)_inset] transition-colors hover:border-emerald-500/25 hover:bg-[#101a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 sm:p-7"
    >
      <span className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/[0.08] text-emerald-300">
          <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <span className="text-base font-semibold leading-6 text-white sm:text-[17px]">
          {title}
        </span>
      </span>
      <span className="mt-4 block max-w-md text-sm leading-7 text-slate-400">
        {description}
      </span>
      <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] px-4 py-2.5 text-sm font-medium text-emerald-300 transition-colors group-hover:border-emerald-500/30 group-hover:bg-emerald-500/[0.12] group-hover:text-emerald-200">
        {cta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}

function DashboardHomeContent() {
  const router = useRouter();
  const { user } = useAuthUser();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const displayName = user.fullName?.trim() || "Pengguna";
  const planLabel = user.plan?.toLowerCase() === "pro" ? "Pro" : "Free";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      clearFocusSelection();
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

      <main className="min-w-0 flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-16 lg:pt-8">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col">
          <div className="flex flex-col gap-5 sm:gap-6">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-6">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
                  Dashboard
                </h1>
                <p className="mt-2 text-sm leading-6 text-slate-400 sm:text-[15px]">
                  Ringkasan informasi potensi pasar Kota Makassar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="inline-flex items-center rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-xs font-medium text-slate-300 sm:text-[13px]">
                  Paket {planLabel}
                </span>
                <NavbarAIAgent activeKecamatan={null} />
              </div>
            </header>

            <section aria-labelledby="welcome-heading" className="max-w-3xl">
              <h2
                id="welcome-heading"
                className="break-words text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-[32px]"
              >
                Selamat datang, {displayName}!
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-7 text-slate-300/85 sm:text-[15px]">
                Kenali karakteristik wilayah dan jelajahi potensi pasar UMKM
                kuliner di Kota Makassar melalui informasi berbasis data.
              </p>
            </section>
          </div>

          <section
            aria-labelledby="statistik-heading"
            className="mt-7 space-y-5 sm:mt-8 sm:space-y-6"
          >
            <SectionHeading
              id="statistik-heading"
              title="Sekilas Kota Makassar"
              description="Gambaran umum kota dengan sumber dan periode data yang jelas."
              meta={
                <p className="inline-flex items-center gap-1.5 text-xs leading-5 text-slate-400">
                  <Database className="h-4 w-4" aria-hidden="true" />
                  Statistik bukan data real-time
                </p>
              }
            />

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
              {statistics.map((item) => (
                <StatisticCard key={item.label} item={item} />
              ))}
            </div>
          </section>

          <section
            aria-labelledby="mulai-heading"
            className="mt-8 space-y-5 sm:mt-10 sm:space-y-6 lg:mt-12"
          >
            <SectionHeading
              id="mulai-heading"
              title="Mulai Eksplorasi"
              description="Pilih langkah berikutnya untuk menjelajahi data potensi pasar wilayah."
            />
            <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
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

          <section
            aria-label="Keterangan data spasial"
            className="mt-8 rounded-2xl border border-white/[0.06] bg-[#0b121a] px-5 py-5 sm:mt-10 sm:px-7 sm:py-6 lg:mt-12"
          >
            <div className="grid gap-4 text-[13px] leading-6 text-slate-400 md:grid-cols-2 md:gap-8">
              <p className="flex items-start gap-2.5">
                <MapPin
                  className="mt-1 h-4 w-4 shrink-0 text-emerald-300/80"
                  aria-hidden="true"
                />
                POI mencakup kategori seperti sekolah, pasar, perkantoran,
                fasilitas kesehatan, dan tempat ibadah. Jumlah titik belum
                ditampilkan sebelum data diverifikasi.
              </p>
              <p className="flex items-start gap-2.5">
                <Route
                  className="mt-1 h-4 w-4 shrink-0 text-emerald-300/80"
                  aria-hidden="true"
                />
                Aksesibilitas ditinjau melalui kepadatan jaringan jalan per
                kecamatan. Nilai agregat tidak ditampilkan sebelum hasil
                pengolahan tersedia.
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
