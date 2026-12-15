"use client";

import { useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, ZoomControl } from "react-leaflet";
import type { Feature, FeatureCollection } from "geojson";
import type { Layer, GeoJSON as LeafletGeoJSONLayer, PathOptions } from "leaflet";
import { LegendaPeta, WARNA_KELAS, LABEL_KELAS } from "./legenda-peta";
import type { MarketPotentialClass } from "@/lib/types/analisis-pasar";

interface Props {
  geojson?: FeatureCollection | null;
  kelasPotensi?: MarketPotentialClass | null;
}

const PUSAT_MAKASSAR: [number, number] = [-5.1477, 119.4327];
const ZOOM_AWAL = 12;

function warnaDariKelas(kelas?: MarketPotentialClass | null): string {
  return kelas ? WARNA_KELAS[kelas] : "#334155";
}

function PetaTematikInner({ geojson, kelasPotensi }: Props) {
  const sudahFit = useRef(false);
  const [tileSiap, setTileSiap] = useState(false);

  const geojsonKey = useMemo(
    () => `${geojson?.features?.length ?? 0}-${kelasPotensi ?? "none"}`,
    [geojson, kelasPotensi],
  );

  const styleFeature = (feature?: Feature): PathOptions => {
    const kls = (feature?.properties as Record<string, unknown>)?.potentialClass as
      | MarketPotentialClass
      | undefined;
    const warna = warnaDariKelas(kls ?? kelasPotensi);
    return {
      color: warna,
      fillColor: warna,
      weight: 1.5,
      fillOpacity: 0.45,
    };
  };

  const onEachFeature = (feature: Feature, layer: Layer) => {
    const props = feature.properties as Record<string, unknown> | undefined;
    const nama = (props?.nama ?? props?.NAMOBJ ?? props?.NAME_3 ?? "Wilayah") as string;
    const kls = (props?.potentialClass ?? kelasPotensi) as MarketPotentialClass | undefined;
    const warna = warnaDariKelas(kls);
    const labelKelas = kls ? LABEL_KELAS[kls] : "-";

    (layer as LeafletGeoJSONLayer).bindPopup(
      `
        <div class="min-w-[160px] p-1">
          <p class="text-[12px] font-semibold text-white/90 mb-1">${nama}</p>
          <div class="flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-sm shrink-0" style="background:${warna}"></span>
            <span class="text-[10px] text-white/60">Potensi Pasar: <strong class="text-white/85">${labelKelas}</strong></span>
          </div>
        </div>
      `,
      { className: "popup-tema-gelap" },
    );

    layer.on({
      mouseover: (e) => {
        const target = e.target as LeafletGeoJSONLayer;
        target.setStyle({ weight: 3, fillOpacity: 0.65 });
      },
      mouseout: (e) => {
        const target = e.target as LeafletGeoJSONLayer;
        target.setStyle(styleFeature(feature));
      },
    });
  };

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden">
      <MapContainer
        center={PUSAT_MAKASSAR}
        zoom={ZOOM_AWAL}
        className="w-full h-full"
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ load: () => setTileSiap(true) }}
        />

        <ZoomControl position="topright" />

        {geojson && (
          <GeoJSON
            key={geojsonKey}
            data={geojson}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}
      </MapContainer>

      <LegendaPeta visible={!!geojson || !!kelasPotensi} />

      {!tileSiap && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 z-[600]">
          <p className="text-[11px] text-white/40">Memuat peta...</p>
        </div>
      )}

      {!geojson && !kelasPotensi && tileSiap && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 z-[500]">
          <div className="bg-black/70 backdrop-blur-xl border border-white/10 rounded-lg px-5 py-3 shadow-lg">
            <p className="text-xs text-white/40">
              Pilih kecamatan dan klik &quot;Lihat Potensi Pasar&quot; untuk melihat peta.
            </p>
          </div>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-[400] px-3 py-[3px] text-[9px] text-white/30 bg-black/40 backdrop-blur-sm text-center">
        &copy;{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          className="text-white/45 hover:text-white/70 underline underline-offset-2"
        >
          OpenStreetMap
        </a>
      </div>
    </div>
  );
}

export default PetaTematikInner;
