"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface LokaGisLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showSubtext?: boolean;
  subtext?: string;
  variant?: "full" | "mark-only" | "text-only";
  className?: string;
}

export function LokaGisLogo({
  size = "md",
  showSubtext = false,
  subtext = "Market Intelligence GIS",
  variant = "full",
  className,
}: LokaGisLogoProps) {
  const iconBoxSizes = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12",
    xl: "w-16 h-16",
  };

  const titleSizes = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-4xl",
  };

  const subtextSizes = {
    sm: "text-[8px]",
    md: "text-[9px]",
    lg: "text-[11px]",
    xl: "text-xs",
  };

  const emblem = (
    <div className="relative flex items-center justify-center shrink-0">
      {/* Dynamic 3-Color Luxury Glow */}
      <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-emerald-500/40 via-cyan-500/30 to-amber-500/40 blur-md opacity-75 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300" />

      {/* Corporate Glass Shield Container */}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-2xl border border-white/20 bg-[#070c14]/90 p-2 shadow-2xl backdrop-blur-xl group-hover:border-emerald-400/50 transition-all duration-300",
          iconBoxSizes[size]
        )}
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-md"
        >
          <defs>
            {/* Emerald Core Gradient */}
            <linearGradient id="lokagis-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#059669" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>

            {/* Cyan Accent Gradient */}
            <linearGradient id="lokagis-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>

            {/* Amber Gold Spark Gradient */}
            <linearGradient id="lokagis-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Precision Coordinates Shield Path (Cyan) */}
          <path
            d="M24 4L39 12.66V29.34L24 38L9 29.34V12.66L24 4Z"
            stroke="url(#lokagis-cyan)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeDasharray="4 2"
            className="opacity-70"
          />

          {/* Outer Spatial Geo Pin (Emerald) */}
          <path
            d="M24 8C16.82 8 11 13.82 11 21C11 29.2 21 38.5 24 41C27 38.5 37 29.2 37 21C37 13.82 31.18 8 24 8Z"
            fill="url(#lokagis-emerald)"
            fillOpacity="0.85"
          />

          {/* Inner Precision Radar Ring (Cyan) */}
          <path
            d="M24 14C20.13 14 17 17.13 17 21C17 25.5 21.5 30 24 31.5C26.5 30 31 25.5 31 21C31 17.13 27.87 14 24 14Z"
            fill="url(#lokagis-cyan)"
            fillOpacity="0.9"
          />

          {/* Strategic Gold Diamond Node */}
          <polygon
            points="24,17 27.5,21 24,25 20.5,21"
            fill="url(#lokagis-gold)"
            className="drop-shadow-sm"
          />

          {/* Center Precision White Node */}
          <circle cx="24" cy="21" r="1.4" fill="#FFFFFF" />
        </svg>
      </div>
    </div>
  );

  const textLabel = (
    <div className="flex flex-col justify-center leading-none">
      <div className="flex items-baseline gap-0.5 tracking-tight">
        <span className={cn("font-black text-white font-sans drop-shadow-sm", titleSizes[size])}>
          Loka
        </span>
        <span
          className={cn(
            "font-black bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent tracking-wide drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]",
            titleSizes[size]
          )}
        >
          GIS
        </span>
      </div>

      {showSubtext && (
        <span className={cn("mt-1.5 font-bold uppercase tracking-[0.22em] text-emerald-400/80 flex items-center gap-1", subtextSizes[size])}>
          <span className="inline-block h-1 w-1 rounded-full bg-emerald-400 animate-ping" />
          {subtext}
        </span>
      )}
    </div>
  );

  return (
    <div className={cn("group flex items-center gap-3.5 select-none cursor-pointer", className)}>
      {variant !== "text-only" && emblem}
      {variant !== "mark-only" && textLabel}
    </div>
  );
}
