"use client";

import dynamic from "next/dynamic";
import type { FeatureCollection } from "geojson";
import type { MarketPotentialClass } from "@/lib/types/analisis-pasar";

const PetaTematikInner = dynamic(() => import("./peta-tematik-inner"), { ssr: false });

interface Props {
  geojson?: FeatureCollection | null;
  kelasPotensi?: MarketPotentialClass | null;
}

export default function PetaTematik(props: Props) {
  return (
    <div className="w-full h-[560px] lg:h-[640px] rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)]" style={{ background: "radial-gradient(ellipse at 30% 20%, #0f1f1a 0%, #0a0a0a 55%)" }}>
      <PetaTematikInner {...props} />
    </div>
  );
}
