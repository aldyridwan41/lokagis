"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map,
  Scale,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { LokaGisLogo } from "@/components/brand/lokagis-logo";

export type TabKey =
  | "peta"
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

// Tab yang menggunakan link navigasi (bukan scroll)
const LINK_TABS: TabKey[] = ["profilUsaha"];
const TAB_ROUTES: Partial<Record<TabKey, string>> = {
  profilUsaha: "/dashboard/profil-usaha",
};

const navItems = [
  { key: "profilUsaha" as TabKey, label: "Profil Usaha", icon: Briefcase },
  { key: "peta" as TabKey, label: "Peta Potensi", icon: Map },
  { key: "ranking" as TabKey, label: "Ranking Kecamatan", icon: BarChart3 },
  { key: "bandingkan" as TabKey, label: "Bandingkan Wilayah", icon: Scale },
  { key: "tentang" as TabKey, label: "Tentang Data", icon: Info },
  { key: "profil" as TabKey, label: "Profil Akun", icon: User },
];

export default function AppSidebar({
  activeTab = "profilUsaha",
  onTabChange = () => {},
  isLoggingOut,
  onLogout,
}: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  // Load collapsed state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lokagis_sidebar_collapsed");
      if (saved !== null) setCollapsed(saved === "true");
    } catch {
      // ignore
    }
  }, []);

  // Save collapsed state to localStorage
  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("lokagis_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <aside
      className={cn(
        "relative flex flex-col border-b border-white/10 bg-[#0d1117] transition-all duration-300 shrink-0",
        "lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r",
        collapsed ? "w-16" : "w-full lg:w-72",
      )}
    >
      {/* Toggle Button */}
      <button
        onClick={toggleCollapsed}
        className="absolute -right-3 top-20 z-50 flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-[#0d1117] text-white/60 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
        title={collapsed ? "Perbesar sidebar" : "Perkecil sidebar"}
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      <div className="flex h-full flex-col">
        {/* Header Branding */}
        <div className={cn("border-b border-white/10", collapsed ? "px-3 py-4" : "px-6 py-5")}>
          <div className={cn("flex items-center", collapsed ? "justify-center" : "")}>
            <LokaGisLogo
              size={collapsed ? "sm" : "md"}
              showSubtext={!collapsed}
              variant={collapsed ? "mark-only" : "full"}
            />
          </div>
        </div>

        {/* Navigation Items */}
        <nav className={cn("flex-1", collapsed ? "px-2 py-4" : "px-4 py-6")}>
          {!collapsed && (
            <>
              <p className="px-3 text-[11px] uppercase tracking-[0.18em] text-white/35">Workspace Navigasi</p>
              <p className="px-3 pt-1.5 text-xs leading-relaxed text-white/45 mb-4">
                Navigasi terpadu 15 Kecamatan Kota Makassar.
              </p>
            </>
          )}

          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              const isLinkTab = LINK_TABS.includes(item.key);
              const route = TAB_ROUTES[item.key];

              // Jika tab adalah link navigasi, gunakan Link
              if (isLinkTab && route) {
                return (
                  <Link
                    key={item.key}
                    href={route}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border transition-all no-underline",
                      collapsed ? "justify-center px-2 py-3" : "w-full px-3.5 py-3 text-sm font-medium text-left",
                      isActive
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                        : "border-transparent text-white/65 hover:border-white/10 hover:bg-white/[0.03] hover:text-white",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              }

              // Untuk tab lainnya, gunakan button dengan scroll
              return (
                <button
                  key={item.key}
                  onClick={() => onTabChange(item.key)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border transition-all cursor-pointer",
                    collapsed ? "justify-center px-2 py-3" : "w-full px-3.5 py-3 text-sm font-medium text-left",
                    isActive
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                      : "border-transparent text-white/65 hover:border-white/10 hover:bg-white/[0.03] hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Footer Logout */}
        <div className={cn("border-t border-white/10", collapsed ? "p-2" : "p-4")}>
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            title={collapsed ? "Keluar" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] transition-colors hover:bg-white/[0.06] hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
              collapsed ? "justify-center px-2 py-3" : "w-full justify-center px-4 py-3 text-sm text-white/80",
            )}
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
            ) : (
              <LogOut className="h-4 w-4 shrink-0" />
            )}
            {!collapsed && <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
