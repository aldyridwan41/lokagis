"use client";

import Link from "next/link";

const contourPaths = [
  "M-20,140 C260,200 520,80 780,150 C900,185 980,140 1060,155",
  "M-20,210 C260,270 520,150 780,220 C900,255 980,210 1060,225",
  "M-20,280 C260,340 520,220 780,290 C900,325 980,280 1060,295",
  "M-20,350 C260,410 520,290 780,360 C900,395 980,350 1060,365",
];

export default function Home() {
  return (
    <div
      className="min-h-screen text-[#F5F1E8]"
      style={{ fontFamily: "var(--font-jakarta)", background: "#0A1412" }}
    >
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6 mx-auto max-w-[1040px]">
        <div className="flex items-center gap-2.5 text-lg tracking-[0.01em]"
          style={{ fontFamily: "var(--font-serif)" }}>
          <span className="relative w-[26px] h-[26px] rounded-full border-[1.5px] border-[#E8A23D]">
            <span className="absolute inset-[6px] rounded-full bg-[#E8A23D]" />
          </span>
          LokaGIS
        </div>
        <div className="flex gap-7 text-[13px] text-[#F5F1E8]/60">
          <Link href="/dashboard" className="hover:text-[#F5F1E8] transition-colors no-underline">Peta</Link>
          <Link href="/dashboard" className="hover:text-[#F5F1E8] transition-colors no-underline">Analisis</Link>
          <Link href="/auth?mode=login" className="hover:text-[#F5F1E8] transition-colors no-underline">Masuk</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-4 pb-20 px-8 mx-auto max-w-[1040px] overflow-hidden">
        {/* Contour SVG */}
        <svg
          className="absolute inset-0 w-full h-full opacity-50 -z-0"
          viewBox="0 0 1040 480"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {contourPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={
                i === 2
                  ? "rgba(232,162,61,0.14)"
                  : "rgba(245,241,232,0.09)"
              }
              strokeWidth="1"
              className="contour-line-landing"
              style={{ animationDelay: `${i * 0.3}s` }}
            />
          ))}
        </svg>

        <div className="relative z-10 max-w-[640px]">
          {/* Eyebrow */}
          <span className="inline-flex items-center gap-2 text-xs tracking-[0.04em] text-[#3CA492] border border-[#1B6659] bg-[#3CA492]/10 px-3.5 py-1.5 rounded-full mb-7">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3CA492]" />
            WebGIS Potensi Pasar UMKM Kuliner
          </span>

          <h1
            className="text-[46px] leading-[1.12] tracking-[-0.01em] mb-[22px]"
            style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}
          >
            Pahami potensi pasar wilayah Makassar{" "}
            <em className="not-italic text-[#E8A23D]">dengan lebih mudah</em>
          </h1>

          <p className="text-base text-[#F5F1E8]/60 max-w-[520px] mb-9 leading-relaxed">
            LokaGIS membantu pelaku UMKM kuliner membaca peluang usaha lewat peta, data
            kepadatan penduduk, dan penjelasan AI yang mudah dipahami. Tidak perlu
            paham GIS.
          </p>

          {/* CTAs */}
          <div className="flex gap-3 mb-14">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-[10px] px-6 py-3 text-[13px] font-medium bg-[#E8A23D] text-[#241503] hover:bg-[#d6932e] transition-colors no-underline"
            >
              Mulai jelajahi peta
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-[10px] px-6 py-3 text-[13px] font-medium border border-[#F5F1E8]/15 text-[#F5F1E8] hover:border-[#F5F1E8]/30 transition-colors no-underline"
            >
              Lihat potensi pasar
            </Link>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { no: 1, title: "Pilih wilayah", desc: "Klik kecamatan di peta atau cari lewat pencarian." },
              { no: 2, title: "Tampilkan visualisasi", desc: "Tekan tombol pada panel untuk melihat potensi pasarnya." },
              { no: 3, title: "Tanya AI kalau bingung", desc: "AI menjelaskan hasilnya pakai bahasa sehari-hari." },
            ].map((s) => (
              <div
                key={s.no}
                className="flex gap-3 p-4 border border-[#F5F1E8]/8 rounded-[10px] bg-[#F5F1E8]/[0.035]"
              >
                <span className="w-[26px] h-[26px] shrink-0 rounded-full border border-[#B97A22] text-[#E8A23D] text-xs font-semibold flex items-center justify-center">
                  {s.no}
                </span>
                <div>
                  <p className="text-[13px] font-semibold mb-1">{s.title}</p>
                  <p className="text-xs text-[#F5F1E8]/40 leading-[1.5]">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Analysis Result Panel */}
      <section className="px-8 py-12 border-t border-[#F5F1E8]/8">
        <div className="max-w-[1040px] mx-auto">
          <p className="text-[11px] tracking-[0.08em] uppercase text-[#F5F1E8]/40 mb-2">Visualisasi potensi</p>
          <h2
            className="text-2xl mb-6"
            style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}
          >
            Kecamatan Panakkukang
          </h2>

          <div className="grid grid-cols-[160px_1fr] gap-7 p-7 border border-[#F5F1E8]/8 rounded-[14px] bg-[#F5F1E8]/[0.035] relative">
            {/* Corners */}
            <span className="absolute -top-px -left-px w-[14px] h-[14px] border-t-2 border-l-2 border-[#B97A22]/70 rounded-tl-lg opacity-70" />
            <span className="absolute -bottom-px -right-px w-[14px] h-[14px] border-b-2 border-r-2 border-[#B97A22]/70 rounded-br-lg opacity-70" />

            {/* Score */}
            <div className="flex flex-col items-start gap-1.5">
              <span
                className="text-[56px] leading-none text-[#fb923c]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                78
              </span>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-full text-[#2a1300] bg-[#fb923c]">
                Potensi tinggi
              </span>
              <div className="flex gap-1 mt-1">
                {[0, 0, 1, 1, 1].map((active, i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-sm ${
                      active ? "bg-[#fb923c]" : "bg-[#F5F1E8]/15"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Text */}
            <div className="flex flex-col justify-center gap-2.5">
              <p className="text-[15px] font-semibold">Wilayah ini cukup ramai dan menjanjikan</p>
              <p className="text-[13px] text-[#F5F1E8]/60 leading-relaxed max-w-[480px]">
                Kepadatan penduduk tinggi dan banyak titik keramaian di sekitarnya membuat
                wilayah ini cocok untuk usaha kuliner dan kebutuhan harian. Jumlah kompetitor
                juga tergolong ramai, sehingga tingkat persaingan dan pembeda usaha perlu diperhatikan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Card */}
      <div className="max-w-[1040px] mx-auto px-8 pb-16">
        <div className="p-7 border border-[#1B6659] bg-[#3CA492]/[0.05] rounded-[14px]">
          <div className="flex items-center gap-3.5 mb-[18px]">
            <span className="w-[34px] h-[34px] shrink-0 rounded-full border border-[#3CA492] flex items-center justify-center text-[#3CA492] text-[15px]">
              ✺
            </span>
            <div>
              <p className="text-sm font-semibold">Tanya insight wilayah ke AI</p>
              <p className="text-xs text-[#F5F1E8]/40 mt-0.5">
                Masih bingung dengan hasil ini? Tanyakan pakai bahasa sehari-hari.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              "Mengapa wilayah ini potensial?",
              "Apa risikonya buka usaha di sini?",
              "Cocok untuk usaha kuliner?",
            ].map((q) => (
              <button
                key={q}
                className="text-xs px-4 py-2.5 rounded-full border border-[#F5F1E8]/15 bg-transparent text-[#F5F1E8]/60 hover:text-[#F5F1E8] hover:border-[#F5F1E8]/25 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
