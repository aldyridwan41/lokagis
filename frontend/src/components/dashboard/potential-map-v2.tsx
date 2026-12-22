"use client";

import { useEffect, useCallback, useRef } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";
import { KecamatanDetailPanel } from "@/components/dashboard/kecamatan-detail-panel";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export interface KelurahanData2 {
  nama: string; kecamatan: string;
  kepadatan: number | null; jumlah_penduduk: number | null;
  luas_km2: number | null; kategori_kepadatan: string | null;
  jumlah_umkm?: number | null;
}

interface Props {
  geojson?: any;
  ranking?: KecamatanRankItem[];
  selectedKecamatan?: KecamatanRankItem | null;
  onKecamatanSelect?: (item: KecamatanRankItem | null) => void;
  isPotentialLayerActive?: boolean;
  onTogglePotentialLayer?: (active: boolean) => void;
  isProfileComplete?: boolean;
  resetViewSignal?: number;
  tileUrl?: string;
  tileKey?: string;
  basemapIdx?: number;
  onBasemapChange?: (idx: number) => void;
  showDensity?: boolean;
  onToggleDensity?: () => void;
  showUMKM?: boolean;
  onToggleUMKM?: () => void;
  umkmItems?: any[];
  onKelurahanSelect?: (data: any) => void;
  onRequestScrollToAnalysis?: () => void;
}

const CLASS_COLORS = {
  tinggi: "#10B981", // Hijau
  sedang: "#F59E0B", // Kuning
  rendah: "#EF4444", // Merah
};

function fitMapToMakassarBounds(map: L.Map, geojson: unknown) {
  const collection = geojson as { features?: unknown[] } | null | undefined;
  if (
    !collection ||
    !Array.isArray(collection.features) ||
    collection.features.length === 0
  ) {
    return;
  }

  try {
    const bounds = L.geoJSON(
      collection as Parameters<typeof L.geoJSON>[0]
    ).getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
      return;
    }
  } catch {
    // fallback below
  }

  map.fitBounds([[-5.04, 119.32], [-5.18, 119.48]]);
}

function MapInit({ geojson }: { geojson: any }) {
  const map = useMap();
  useEffect(() => {
    fitMapToMakassarBounds(map, geojson);
  }, [map, geojson]);
  return null;
}

export default function PotentialMapV2({
  geojson,
  ranking = [],
  selectedKecamatan,
  onKecamatanSelect,
  isPotentialLayerActive = false,
  onTogglePotentialLayer,
  isProfileComplete = false,
  resetViewSignal = 0,
}: Props) {
  const router = useRouter();
  const mapRef = useRef<L.Map | null>(null);
  const geojsonLayerRef = useRef<L.GeoJSON | null>(null);
  const selectedKecamatanRef = useRef<KecamatanRankItem | null>(
    selectedKecamatan ?? null
  );

  useEffect(() => {
    selectedKecamatanRef.current = selectedKecamatan ?? null;
  }, [selectedKecamatan]);

  useEffect(() => {
    if (resetViewSignal === 0) return;
    const map = mapRef.current;
    if (!map || !geojson) return;
    fitMapToMakassarBounds(map, geojson);
  }, [resetViewSignal, geojson]);

  const getStyle = useCallback(
    (feature: any) => {
      if (!isPotentialLayerActive || !isProfileComplete) {
        return {
          fillColor: "#374151",
          fillOpacity: 0.35,
          weight: 0.5,
          opacity: 0.5,
          color: "rgba(0, 0, 0, 0.4)",
        };
      }
      const cls = feature?.properties?.potentialClass as keyof typeof CLASS_COLORS | undefined;
      const color = cls && CLASS_COLORS[cls] ? CLASS_COLORS[cls] : "#6B7280";
      return {
        fillColor: color,
        fillOpacity: 0.55,
        weight: 0.5,
        opacity: 0.4,
        color: "rgba(0, 0, 0, 0.3)",
      };
    },
    [isPotentialLayerActive, isProfileComplete]
  );

  const getFeatureStyle = useCallback(
    (feature: Parameters<typeof getStyle>[0]) => {
      const baseStyle = getStyle(feature);
      const props = feature?.properties;
      const isSelected =
        selectedKecamatan &&
        (props?.kecamatanId === selectedKecamatan.id ||
          props?.NAME_3?.toLowerCase() === selectedKecamatan.nama?.toLowerCase() ||
          props?.kecamatan?.toLowerCase() === selectedKecamatan.nama?.toLowerCase());

      if (!isSelected) return baseStyle;

      return {
        ...baseStyle,
        weight: 3,
        opacity: 1,
        color: "#ffffff",
        fillOpacity: Math.min((baseStyle.fillOpacity ?? 0.55) + 0.18, 0.82),
      };
    },
    [getStyle, selectedKecamatan]
  );

  // Sync selection from parent
  useEffect(() => {
    if (!geojsonLayerRef.current) return;

    geojsonLayerRef.current.eachLayer((layer: any) => {
      const props = layer.feature?.properties;
      const isSelected =
        selectedKecamatan &&
        (props?.kecamatanId === selectedKecamatan.id ||
          props?.NAME_3?.toLowerCase() === selectedKecamatan.nama?.toLowerCase() ||
          props?.kecamatan?.toLowerCase() === selectedKecamatan.nama?.toLowerCase());

      layer.setStyle(getFeatureStyle(layer.feature));

      if (isSelected) {
        layer.bringToFront();

        if (mapRef.current) {
          const bounds = layer.getBounds();
          if (bounds.isValid()) {
            mapRef.current.flyToBounds(bounds, { padding: [50, 50], maxZoom: 14, duration: 1.2 });
          }
        }
      }
    });
  }, [selectedKecamatan, getFeatureStyle]);

  const onEachFeature = useCallback(
    (feature: any, layer: L.GeoJSON) => {
      const props = feature.properties || {};
      const nama = props.kecamatan || props.NAME_3 || props.nama || "Kecamatan";

      layer.bindTooltip(
        `<div><strong>${nama}</strong><br/>Rank #${props.rank || "-"} • Skor ${props.score || "-"}/100</div>`,
        { sticky: true, direction: "top", className: "kel-tooltip" }
      );

      layer.on("add", () => {
        const element = (
          layer as unknown as { getElement?: () => Element | null }
        ).getElement?.();
        if (element) {
          element.setAttribute(
            "data-kecamatan-id",
            String(props.kecamatanId ?? "")
          );
          element.setAttribute("data-kecamatan-nama", nama);
        }
      });

      layer.on({
        click: () => {
          const item = ranking.find(
            (r) => r.id === props.kecamatanId || r.nama.toLowerCase() === nama.toLowerCase()
          );
          if (item) {
            onKecamatanSelect?.(item);
          }
        },
        mouseover: (e) => {
          const t = e.target;
          if (selectedKecamatanRef.current?.nama !== nama) {
            const baseStyle = getStyle(feature);
            t.setStyle({
              ...baseStyle,
              weight: 1.5,
              opacity: 0.95,
              color: "#f8fafc",
              fillOpacity: Math.min((baseStyle.fillOpacity ?? 0.55) + 0.08, 0.68),
            });
          }
        },
        mouseout: (e) => {
          const t = e.target;
          if (selectedKecamatanRef.current?.nama !== nama) {
            t.setStyle(getStyle(feature));
          }
        },
      });
    },
    [ranking, onKecamatanSelect, getStyle]
  );

  return (
    <div className="relative h-[calc(100vh-210px)] min-h-[640px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0a0f16] shadow-2xl">
      {/* Map Backdrop Ambient Glow */}
      <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />

      {/* Layer Toggle Control Bar Overlay */}
      {/* Layer Toggle Control Bar Overlay */}
      <div className="absolute top-5 left-5 z-[1000] flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 rounded-2xl border border-white/15 bg-black/85 p-2.5 px-4 backdrop-blur-xl shadow-2xl">
        <span className="text-xs font-bold text-white flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Layer Warna Potensi Spasial:
        </span>
        <button
          type="button"
          onClick={() => {
            if (!isProfileComplete) {
              toast.warning("Lengkapi Profil Usaha terlebih dahulu untuk melihat warna potensi pasar di peta!", {
                action: {
                  label: "Lengkapi Profil",
                  onClick: () => router.push("/dashboard/profil-usaha"),
                },
              });
              return;
            }
            onTogglePotentialLayer?.(!isPotentialLayerActive);
          }}
          className={cn(
            "rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-lg",
            isPotentialLayerActive && isProfileComplete
              ? "bg-emerald-500 text-[#03140e] shadow-[0_0_15px_rgba(16,185,129,0.5)] hover:bg-emerald-400"
              : !isProfileComplete
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30"
              : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
          )}
        >
          {!isProfileComplete ? (
            <>
              <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>Terkunci (Lengkapi Profil Dulu)</span>
            </>
          ) : isPotentialLayerActive ? (
            <span>🟢 Warna Aktif (Tinggi, Sedang, Rendah)</span>
          ) : (
            <span>⚪ Mode Netral (Klik untuk Aktifkan Warna)</span>
          )}
        </button>
      </div>

      {/* Helper Badge (Top-Center / Top-Right Hint) */}
      <div className="absolute top-5 right-5 sm:right-20 z-[999] hidden md:flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-black/75 px-3.5 py-2 backdrop-blur-md text-[11px] font-semibold text-emerald-300 shadow-xl">
        <span>💡 Petunjuk: Klik pada wilayah peta untuk info statistik detail</span>
      </div>

      {geojson ? (
        <MapContainer
          center={[-5.14, 119.43]}
          zoom={12}
          minZoom={11}
          maxZoom={18}
          className="w-full h-full"
          zoomControl={true}
          attributionControl={false}
          ref={mapRef}
        >
          <MapInit geojson={geojson} />
          <TileLayer
            url="https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
            subdomains={["mt0", "mt1", "mt2", "mt3"]}
            maxZoom={20}
          />
          <GeoJSON
            key={
              JSON.stringify(geojson) +
              "|" +
              String(isPotentialLayerActive) +
              "|" +
              String(isProfileComplete) +
              "|" +
              (selectedKecamatan?.id ?? "none")
            }
            data={geojson}
            style={getFeatureStyle}
            onEachFeature={onEachFeature}
            ref={(r) => {
              geojsonLayerRef.current = r;
            }}
          />
        </MapContainer>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-white/50 text-sm">
          Memuat data peta 15 Kecamatan...
        </div>
      )}

      {/* Map Legend Overlay */}
      <div className="absolute bottom-5 left-5 z-[1000] rounded-2xl border border-white/15 bg-black/90 p-4 backdrop-blur-xl shadow-2xl space-y-2.5 max-w-sm">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white">
            Keterangan Warna Peta Potensi
          </p>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-white/10 bg-white/5">
            {!isProfileComplete ? (
              <span className="text-amber-400">🔒 Terkunci</span>
            ) : isPotentialLayerActive ? (
              <span className="text-emerald-400">🟢 Layer Aktif</span>
            ) : (
              <span className="text-white/60">⚪ Mode Netral</span>
            )}
          </span>
        </div>

        {!isProfileComplete ? (
          <div className="flex items-center gap-2 text-xs text-amber-300 pt-1">
            <Lock className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Warna peta masih terkunci. Lengkapi Profil Usaha untuk membuka analisis visual potensi wilayah.</span>
          </div>
        ) : isPotentialLayerActive ? (
          <div className="grid grid-cols-1 gap-2 text-xs pt-1">
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 shadow-[0_0_10px_#10B981] shrink-0" />
              <span className="text-white/90 font-medium">🟢 <strong>Potensi Tinggi</strong> (Skor &gt;66,67–100)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-full bg-amber-500 shadow-[0_0_10px_#F59E0B] shrink-0" />
              <span className="text-white/90 font-medium">🟡 <strong>Potensi Sedang</strong> (Skor &gt;33,33–66,67)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-full bg-red-500 shadow-[0_0_10px_#EF4444] shrink-0" />
              <span className="text-white/90 font-medium">🔴 <strong>Potensi Rendah</strong> (Skor 0–33,33)</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-white/60 leading-relaxed">
            Klik tombol <strong className="text-emerald-400">"Warna Netral"</strong> di pojok kiri atas peta untuk menyalakan gradasi warna potensi wilayah.
          </p>
        )}
      </div>

      {/* Floating Kecamatan Detail Pop-up Overlay Card */}
      {selectedKecamatan && (
        <div className="absolute top-4 right-4 z-[1000] w-[360px] sm:w-[420px] max-h-[calc(100%-32px)] overflow-y-auto animate-in fade-in zoom-in-95 scrollbar-thin rounded-3xl shadow-2xl">
          <KecamatanDetailPanel
            kecamatan={selectedKecamatan}
            onClose={() => onKecamatanSelect?.(null)}
          />
        </div>
      )}
    </div>
  );
}
