"use client";

import { useMemo, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, ZoomControl } from "react-leaflet";
import type { FeatureCollection, Feature } from "geojson";
import type { Layer, GeoJSON as LeafletGeoJSONLayer } from "leaflet";
import { Users, MapPinned, Store, Navigation, Bot, Sparkles, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { KecamatanRankItem } from "@/lib/types/analisis-pasar";
import { jelaskanDenganAI } from "@/lib/api/market-potential";

interface Props {
  geojson: FeatureCollection | null;
  ranking: KecamatanRankItem[];
}

type ActiveIndicator = "kepadatanPenduduk" | "poi" | "jumlahUmkmKompetitor" | "aksesibilitas";

const INDICATOR_CONFIG: Record<
  ActiveIndicator,
  {
    label: string;
    unit: string;
    icon: typeof Users;
    lowColor: string;
    highColor: string;
    accentHex: string;
    textColor: string;
    badgeBg: string;
    description: string;
  }
> = {
  kepadatanPenduduk: {
    label: "Kepadatan Penduduk",
    unit: "jiwa/km²",
    icon: Users,
    lowColor: "#064e3b",
    highColor: "#10b981",
    accentHex: "#10b981",
    textColor: "text-emerald-400",
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    description: "Kepadatan populasi jiwa per km² di setiap wilayah kecamatan.",
  },
  poi: {
    label: "Kepadatan POI",
    unit: "titik/km²",
    icon: MapPinned,
    lowColor: "#1e3a8a",
    highColor: "#3b82f6",
    accentHex: "#3b82f6",
    textColor: "text-blue-400",
    badgeBg: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    description: "Kepadatan titik keramaian public fasilitas per km².",
  },
  jumlahUmkmKompetitor: {
    label: "Usaha Kuliner Sejenis",
    unit: "titik/km²",
    icon: Store,
    lowColor: "#78350f",
    highColor: "#f59e0b",
    accentHex: "#f59e0b",
    textColor: "text-amber-400",
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    description: "Kepadatan lokasi pesaing usaha kuliner sejenis per km².",
  },
  aksesibilitas: {
    label: "Aksesibilitas Wilayah",
    unit: "km jalan/km²",
    icon: Navigation,
    lowColor: "#581c87",
    highColor: "#a855f7",
    accentHex: "#a855f7",
    textColor: "text-purple-400",
    badgeBg: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    description: "Panjang jaringan jalan utama per km² di kecamatan.",
  },
};

const PUSAT_MAKASSAR: [number, number] = [-5.1477, 119.4327];

function getInterpolatedColor(ratio: number, lowHex: string, highHex: string): string {
  const hexToRgb = (hex: string) => {
    const clean = hex.replace("#", "");
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
    };
  };

  const c1 = hexToRgb(lowHex);
  const c2 = hexToRgb(highHex);

  const r = Math.round(c1.r + ratio * (c2.r - c1.r));
  const g = Math.round(c1.g + ratio * (c2.g - c1.g));
  const b = Math.round(c1.b + ratio * (c2.b - c1.b));

  return `rgb(${r}, ${g}, ${b})`;
}

export default function ThematicIndicatorMapInner({ geojson, ranking }: Props) {
  const [activeIndicator, setActiveIndicator] = useState<ActiveIndicator>("kepadatanPenduduk");
  const [selectedKec, setSelectedKec] = useState<KecamatanRankItem | null>(null);

  // AI Agent States
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");

  const config = INDICATOR_CONFIG[activeIndicator];

  // Calculate Min/Max for Active Indicator
  const { minVal, maxVal, valuesMap } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    const map = new Map<string, number>();

    ranking.forEach((r) => {
      const val = r.ringkasanData[activeIndicator] ?? 0;
      map.set(r.nama.toLowerCase(), val);
      if (val < min) min = val;
      if (val > max) max = val;
    });

    if (min === Infinity) min = 0;
    if (max === -Infinity) max = 100;

    return { minVal: min, maxVal: max, valuesMap: map };
  }, [ranking, activeIndicator]);

  const handleSelectKecamatan = async (item: KecamatanRankItem) => {
    setSelectedKec(item);
    setAiAnalysis(null);
    setIsAiLoading(true);

    const val = item.ringkasanData[activeIndicator] ?? 0;

    try {
      const payload = {
        kecamatan: { id: item.id, nama: item.nama },
        pertanyaan: `Jelaskan indikator ${config.label} (${val} ${config.unit}) di Kecamatan ${item.nama}`,
        indicators: ["kepadatan_penduduk", "jumlah_umkm_kompetitor", "poi", "aksesibilitas"] as any,
        ringkasanData: item.ringkasanData,
        result: {
          potentialClass: item.kelas,
          score: item.skor,
          rank: item.rank,
          insight: `Data ${config.label}: ${val} ${config.unit}`,
        },
      };

      const res = await jelaskanDenganAI(payload);
      if (res && res.penjelasan) {
        setAiAnalysis(res.penjelasan);
      } else {
        setAiAnalysis(
          `Berdasarkan data Web GIS Kecamatan ${item.nama}:\n` +
            `• Indikator Aktif: ${config.label}\n` +
            `• Nilai Mentah: ${val.toLocaleString("id-ID")} ${config.unit}\n` +
            `• Peringkat Potensi: Rank #${item.rank} (Skor ${item.skor}/100)`
        );
      }
    } catch {
      setAiAnalysis(
        `Berdasarkan data Web GIS Kecamatan ${item.nama}:\n` +
          `• ${config.label}: ${val.toLocaleString("id-ID")} ${config.unit}\n` +
          `• Total Skor Potensi AHP: ${item.skor}/100`
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCustomQuestion = async () => {
    if (!customQuestion.trim() || !selectedKec) return;

    const GIS_KEYWORDS = [
      "penduduk", "jiwa", "kepadatan",
      "poi", "keramaian", "titik",
      "umkm", "kuliner", "pesaing", "kompetitor", "usaha",
      "akses", "aksesibilitas", "jalan",
      "skor", "ahp", "kelas", "potensi", "rank", "peringkat", "urutan",
      "luas", "km2", "wilayah", "kecamatan", "makassar", "indikator", "data"
    ];

    const q = customQuestion.toLowerCase().trim();
    const isGis = GIS_KEYWORDS.some((kw) => q.includes(kw));

    if (!isGis) {
      setAiAnalysis("Informasi tersebut belum tersedia dalam data Web GIS.");
      return;
    }

    setIsAiLoading(true);
    try {
      const item = selectedKec;
      const payload = {
        kecamatan: { id: item.id, nama: item.nama },
        pertanyaan: customQuestion,
        indicators: ["kepadatan_penduduk", "jumlah_umkm_kompetitor", "poi", "aksesibilitas"] as any,
        ringkasanData: item.ringkasanData,
        result: {
          potentialClass: item.kelas,
          score: item.skor,
          rank: item.rank,
          insight: "Analisis tematik",
        },
      };
      const res = await jelaskanDenganAI(payload);
      if (res && res.penjelasan) {
        setAiAnalysis(res.penjelasan);
      } else {
        setAiAnalysis("Informasi tersebut belum tersedia dalam data Web GIS.");
      }
    } catch {
      setAiAnalysis("Informasi tersebut belum tersedia dalam data Web GIS.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const styleFeature = (feature?: Feature): any => {
    const props = feature?.properties as Record<string, any>;
    const nama = (props?.nama ?? props?.NAMOBJ ?? props?.NAME_3 ?? "").toString().toLowerCase();
    const val = valuesMap.get(nama) ?? minVal;

    const range = maxVal - minVal || 1;
    const ratio = Math.max(0, Math.min(1, (val - minVal) / range));
    const fillColor = getInterpolatedColor(ratio, config.lowColor, config.highColor);

    const isSelected = selectedKec && selectedKec.nama.toLowerCase() === nama;

    return {
      color: isSelected ? "#ffffff" : config.accentHex,
      fillColor: fillColor,
      weight: isSelected ? 3 : 1.5,
      fillOpacity: isSelected ? 0.85 : 0.6,
    };
  };

  const onEachFeature = (feature: Feature, layer: Layer) => {
    const props = feature.properties as Record<string, any>;
    const nama = (props?.nama ?? props?.NAMOBJ ?? props?.NAME_3 ?? "Wilayah").toString();
    const foundRank = ranking.find((r) => r.nama.toLowerCase() === nama.toLowerCase());

    layer.on({
      click: () => {
        if (foundRank) {
          void handleSelectKecamatan(foundRank);
        }
      },
      mouseover: (e) => {
        const target = e.target as LeafletGeoJSONLayer;
        target.setStyle({ weight: 3.5, fillOpacity: 0.85 });
      },
      mouseout: (e) => {
        const target = e.target as LeafletGeoJSONLayer;
        target.setStyle(styleFeature(feature));
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* 4 Indicator Switcher Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(Object.keys(INDICATOR_CONFIG) as ActiveIndicator[]).map((key) => {
          const cfg = INDICATOR_CONFIG[key];
          const Icon = cfg.icon;
          const isActive = activeIndicator === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveIndicator(key);
                setSelectedKec(null);
                setAiAnalysis(null);
              }}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                isActive
                  ? `${cfg.badgeBg} shadow-lg scale-[1.02]`
                  : "border-white/10 bg-[#0d1420] text-white/60 hover:bg-[#121c2d] hover:text-white"
              )}
            >
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                  isActive ? "border-white/20 bg-black/40 text-white" : "border-white/10 bg-white/5 text-white/60"
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate leading-tight">{cfg.label}</p>
                <p className="text-[10px] opacity-70 font-mono mt-0.5">{cfg.unit}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Map + Side Panel Grid Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Leaflet Thematic Map Container */}
        <div className="lg:col-span-2 relative h-[520px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#080d16]">
          <MapContainer
            center={PUSAT_MAKASSAR}
            zoom={12}
            className="w-full h-full"
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ZoomControl position="topright" />

            {geojson && (
              <GeoJSON
                key={`${activeIndicator}-${ranking.length}`}
                data={geojson}
                style={styleFeature}
                onEachFeature={onEachFeature}
              />
            )}
          </MapContainer>

          {/* Dynamic Map Legend Overlay */}
          <div className="absolute bottom-4 left-4 z-[1000] rounded-2xl border border-white/15 bg-black/90 p-4 backdrop-blur-xl shadow-2xl space-y-2 max-w-xs">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white flex items-center justify-between">
              <span>Gradasi {config.label}</span>
              <span className="text-[10px] font-mono text-white/50">{config.unit}</span>
            </p>
            <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ background: `linear-gradient(to right, ${config.lowColor}, ${config.highColor})` }} />
            <div className="flex justify-between text-[10px] font-mono text-white/70">
              <span>Min: {minVal.toLocaleString("id-ID")}</span>
              <span>Max: {maxVal.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>

        {/* Selected Kecamatan Details & AI Explanation Panel */}
        <div className="rounded-3xl border border-white/10 bg-[#070c14] p-5 space-y-4 shadow-2xl flex flex-col justify-between">
          {!selectedKec ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 p-6 text-white/50">
              <div className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400">
                <MapPinned className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Eksplorasi Tematik Wilayah</h4>
              <p className="text-xs leading-relaxed max-w-xs">
                Klik salah satu polygon kecamatan pada peta tematik untuk melihat nilai mentah <strong>{config.label}</strong> dan penjelasan dari AI Agent.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header */}
              <div className="border-b border-white/10 pb-3 flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                    Rank #{selectedKec.rank} dari 15
                  </span>
                  <h3 className="text-lg font-extrabold text-white mt-1">
                    Kecamatan {selectedKec.nama}
                  </h3>
                </div>
              </div>

              {/* Raw Value Display */}
              <div className="rounded-2xl border border-white/10 bg-[#0d1522] p-4 space-y-1">
                <p className="text-[10px] text-white/50 uppercase font-semibold">
                  Nilai Mentah {config.label}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className={cn("text-2xl font-black tracking-tight", config.textColor)}>
                    {(selectedKec.ringkasanData[activeIndicator] ?? 0).toLocaleString("id-ID")}
                  </span>
                  <span className="text-xs font-bold text-white/40">{config.unit}</span>
                </div>
              </div>

              {/* AI Agent Explanation */}
              <div className="rounded-2xl border border-emerald-500/30 bg-[#040910] p-4 space-y-3 shadow-xl">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <Bot className="h-4 w-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white flex items-center gap-1">
                    <span>AI Agent Tematik</span>
                    <Sparkles className="h-3 w-3 text-emerald-400" />
                  </h4>
                </div>

                {isAiLoading ? (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 p-2">
                    <div className="h-3.5 w-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                    <span>AI sedang menganalisis data {config.label}...</span>
                  </div>
                ) : (
                  <div className="text-xs text-white/80 leading-relaxed whitespace-pre-line font-medium bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">
                    {aiAnalysis || "Memuat penjelasan..."}
                  </div>
                )}

                {/* Custom Question */}
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleCustomQuestion();
                    }}
                    placeholder={`Tanya AI tentang ${config.label}...`}
                    className="flex-1 rounded-xl border border-white/15 bg-black px-3 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCustomQuestion()}
                    disabled={isAiLoading}
                    className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-[#03140e] hover:bg-emerald-400 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
