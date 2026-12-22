"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  LogOut,
  Map,
  MapPinned,
  Menu,
  Scale,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { LokaGisLogo } from "@/components/brand/lokagis-logo";

export type TabKey =
  | "dashboard"
  | "peta"
  | "alternatif"
  | "ranking"
  | "bandingkan"
  | "tentang"
  | "profil"
  | "profilUsaha";

type AppSidebarProps = {
  activeTab?: TabKey;
  onTabChange?: (tab: TabKey) => void;
  isLoggingOut: boolean;
  onLogout: () => void;
};

const navItems = [
  { key: "dashboard" as TabKey, label: "Dashboard", icon: LayoutDashboard },
  { key: "peta" as TabKey, label: "Peta Potensi Pasar", icon: Map },
  { key: "alternatif" as TabKey, label: "Alternatif Wilayah", icon: MapPinned },
  { key: "ranking" as TabKey, label: "Ranking Kecamatan", icon: BarChart3 },
  { key: "bandingkan" as TabKey, label: "Bandingkan Wilayah", icon: Scale },
  { key: "tentang" as TabKey, label: "Tentang Data", icon: Info },
  { key: "profil" as TabKey, label: "Profil Akun", icon: User },
];

const DASHBOARD_ROUTE = "/dashboard";
const PETA_ROUTE = "/dashboard/peta";
const PROFIL_USAHA_ROUTE = "/dashboard/profil-usaha";

const SIDEBAR_STORAGE_KEY = "lokagis_sidebar_collapsed";
const SIDEBAR_CHANGE_EVENT = "lokagis-sidebar-change";
const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

let fallbackCollapsed: boolean | null = null;

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (saved !== null) return saved === "true";
  } catch {
    // ignore storage errors
  }

  return fallbackCollapsed ?? false;
}

function getServerSidebarCollapsed(): boolean {
  return false;
}

function subscribeSidebarCollapsed(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY) onStoreChange();
  };
  const handleLocalChange = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, handleLocalChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, handleLocalChange);
  };
}

function writeSidebarCollapsed(next: boolean): void {
  fallbackCollapsed = next;

  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

function notifyLeafletResize(): void {
  if (typeof window === "undefined") return;

  window.requestAnimationFrame(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function SidebarTooltip({
  label,
  visible,
}: {
  label: string;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <span
      role="tooltip"
      className="pointer-events-none invisible absolute left-full top-1/2 z-[70] ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
    >
      {label}
    </span>
  );
}

function SidebarNav({
  activeTab,
  compact,
  onSelect,
}: {
  activeTab: TabKey;
  compact: boolean;
  onSelect: (tab: TabKey) => void;
}) {
  return (
    <nav
      aria-label="Navigasi utama"
      className={cn("flex-1 pt-3 pb-3", compact ? "px-2" : "px-3")}
    >
      <div className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;

          return (
            <div key={item.key} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(item.key)}
                title={compact ? item.label : undefined}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-10 w-full items-center rounded-xl border text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70",
                  compact ? "justify-center" : "gap-3 px-3",
                  isActive
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                    : "border-transparent text-white/65 hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400 transition-opacity",
                    isActive ? "opacity-100" : "opacity-0"
                  )}
                />
                <Icon
                  className="h-[18px] w-[18px] shrink-0"
                  strokeWidth={1.8}
                />
                {!compact && (
                  <span className="truncate whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
              <SidebarTooltip label={item.label} visible={compact} />
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function SidebarFooter({
  activeTab,
  compact,
  isLoggingOut,
  onLogout,
  onProfileClick,
}: {
  activeTab: TabKey;
  compact: boolean;
  isLoggingOut: boolean;
  onLogout: () => void;
  onProfileClick?: () => void;
}) {
  const isProfileActive = activeTab === "profilUsaha";

  return (
    <div
      className={cn(
        "space-y-1.5 border-t border-white/10",
        compact ? "p-2" : "p-3"
      )}
    >
      <div className="group relative">
        <Link
          href="/dashboard/profil-usaha"
          onClick={onProfileClick}
          title={compact ? "Profil Usaha" : undefined}
          aria-label="Profil Usaha"
          aria-current={isProfileActive ? "page" : undefined}
          className={cn(
            "relative flex h-10 w-full items-center rounded-xl border text-sm font-medium transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70",
            compact ? "justify-center" : "gap-3 px-3",
            isProfileActive
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
              : "border-transparent text-white/65 hover:bg-white/[0.04] hover:text-white"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400 transition-opacity",
              isProfileActive ? "opacity-100" : "opacity-0"
            )}
          />
          <User className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          {!compact && <span className="whitespace-nowrap">Profil Usaha</span>}
        </Link>
        <SidebarTooltip label="Profil Usaha" visible={compact} />
      </div>

      <div className="group relative">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          title={compact ? "Keluar" : undefined}
          aria-label="Keluar"
          className={cn(
            "flex h-10 w-full items-center rounded-xl border border-white/10 bg-white/[0.03] text-sm font-medium text-white/75 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70",
            compact ? "justify-center" : "justify-center gap-2 px-3"
          )}
        >
          {isLoggingOut ? (
            <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin text-emerald-400" />
          ) : (
            <LogOut
              className="h-[18px] w-[18px] shrink-0"
              strokeWidth={1.8}
            />
          )}
          {!compact && (
            <span className="whitespace-nowrap">
              {isLoggingOut ? "Keluar..." : "Keluar"}
            </span>
          )}
        </button>
        <SidebarTooltip label="Keluar" visible={compact} />
      </div>
    </div>
  );
}

export default function AppSidebar({
  activeTab = "peta",
  onTabChange = () => {},
  isLoggingOut,
  onLogout,
}: AppSidebarProps) {
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    readSidebarCollapsed,
    getServerSidebarCollapsed
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    notifyLeafletResize();
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const handleResize = () => {
      if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    writeSidebarCollapsed(!collapsed);
  };

  const handleNavigateTab = (tab: TabKey) => {
    if (tab === "dashboard") {
      if (pathname !== DASHBOARD_ROUTE) {
        router.push(DASHBOARD_ROUTE);
      } else {
        onTabChange(tab);
      }
      return;
    }

    if (tab === "profilUsaha") {
      if (pathname !== PROFIL_USAHA_ROUTE) {
        router.push(PROFIL_USAHA_ROUTE);
      } else {
        onTabChange(tab);
      }
      return;
    }

    if (pathname !== PETA_ROUTE) {
      router.push(`${PETA_ROUTE}#${tab}`);
      return;
    }
    onTabChange(tab);
  };

  const handleMobileTabChange = (tab: TabKey) => {
    handleNavigateTab(tab);
    setMobileOpen(false);
  };

  const handleMobileLogout = () => {
    setMobileOpen(false);
    onLogout();
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex h-14 w-full items-center gap-3 border-b border-white/10 bg-[#0d1117]/95 px-4 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          aria-controls="mobile-dashboard-sidebar"
          title="Buka menu navigasi"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
        >
          <Menu className="h-5 w-5" />
        </button>
        <LokaGisLogo size="sm" showSubtext={false} variant="full" />
      </header>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[80] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi LokaGIS"
        >
          <button
            type="button"
            aria-label="Tutup latar navigasi"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm cursor-default"
          />
          <div
            id="mobile-dashboard-sidebar"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#0d1117] shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <LokaGisLogo size="sm" showSubtext={false} variant="full" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                title="Tutup menu navigasi"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <SidebarNav
              activeTab={activeTab}
              compact={false}
              onSelect={handleMobileTabChange}
            />
            <SidebarFooter
              activeTab={activeTab}
              compact={false}
              isLoggingOut={isLoggingOut}
              onLogout={handleMobileLogout}
              onProfileClick={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop collapsible sidebar */}
      <aside
        id="dashboard-sidebar"
        aria-label="Sidebar navigasi LokaGIS"
        data-collapsed={collapsed ? "true" : "false"}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "width") {
            notifyLeafletResize();
          }
        }}
        className={cn(
          "hidden lg:sticky lg:top-0 lg:z-50 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-r lg:border-white/10 lg:bg-[#0d1117]",
          "transition-[width] duration-300 ease-in-out",
          collapsed ? "lg:w-16" : "lg:w-56"
        )}
      >
        <button
          type="button"
          onClick={toggleCollapsed}
          title={collapsed ? "Perbesar sidebar" : "Perkecil sidebar"}
          aria-label={collapsed ? "Perbesar sidebar" : "Perkecil sidebar"}
          aria-expanded={!collapsed}
          aria-controls="dashboard-sidebar"
          className="absolute -right-3.5 top-[50px] z-[60] flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#0d1117] text-white/60 shadow-lg transition-colors hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="border-b border-white/10">
          <div
            className={cn(
              "flex h-16 items-center",
              collapsed ? "justify-center px-0" : "px-4"
            )}
          >
            <LokaGisLogo
              size="sm"
              showSubtext={false}
              variant={collapsed ? "mark-only" : "full"}
            />
          </div>
        </div>

        <SidebarNav
          activeTab={activeTab}
          compact={collapsed}
          onSelect={handleNavigateTab}
        />
        <SidebarFooter
          activeTab={activeTab}
          compact={collapsed}
          isLoggingOut={isLoggingOut}
          onLogout={onLogout}
        />
      </aside>
    </>
  );
}
