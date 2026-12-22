"use client";

import { useMemo } from "react";
import {
  ArrowRight,
  Info,
  MapPin,
  MapPinned,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  findAreaAlternatives,
  formatDistanceKm,
  type AlternatifWilayahItem,
} from "@/lib/alternatif-wilayah";
import type { KecamatanOption } from "@/lib/api/market-potential";
import type {
  KecamatanRankItem,
  OverviewResponsePayload,
} from "@/lib/types/analisis-pasar";
import {
  getFocusSourceName,
  getFocusSourceSentence,
  normalizeKecamatanName,
  type ActiveFocus,
} from "@/lib/focus-wilayah";

interface AlternatifWilayahSectionProps {
  focus: ActiveFocus | null;
  ranking: KecamatanRankItem[];
  geojson: OverviewResponsePayload["geojson"];
  options: KecamatanOption[];
  dataValidated: boolean;
  loading?: boolean;
  onPickFocus: (item: KecamatanRankItem) => void;
  onOpenOnMap: (kecamatanId: string) => void;
  onGoToMap: () => void;
}

function classBadgeClass(kelas: string): string {
  if (kelas === "tinggi") {
    return "border-emerald-500/30 bg-emerald-500/15 text-emerald-300";
  }
  if (kelas === "sedang") {
    return "border-amber-500/30 bg-amber-500/15 text-amber-300";
  }
  return "border-rose-500/30 bg-rose-500/15 text-rose-300";
}

function classLabel(kelas: string): string {
  if (kelas === "tinggi") return "Potensi Tinggi";
  if (kelas === "sedang") return "Potensi Sedang";
  return "Potensi Rendah";
}

export default function AlternatifWilayahSection({
  focus,
  ranking,
  geojson,
  options,
  dataValidated,
  loading = false,
  onPickFocus,
  onOpenOnMap,
  onGoToMap,
}: AlternatifWilayahSectionProps) {
  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    [options],
  );

  const alternatives = useMemo<AlternatifWilayahItem[]>(() => {
    if (!focus || !dataValidated) return [];
    return findAreaAlternatives({
      focus: focus.item,
      ranking,
      geojson,
      limit: 3,
    });
  }, [focus, dataValidated, ranking, geojson]);

  const handlePickFocus = (optionId: string) => {
    if (!optionId) return;
    const option = options.find((item) => item.id === optionId);
    if (!option) return;

    const targetName = normalizeKecamatanName(option.nama);
    const target = ranking.find(
      (item) => normalizeKecamatanName(item.nama) === targetName,
    );
    if (target) onPickFocus(target);
  };

  return (
    <section id="alternatif" className="scroll-mt-40 lg:scroll-mt-28 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <MapPinned className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">
              Alternatif Wilayah
            </h2>
            <p className="text-xs text-white/60 mt-0.5">
              Panduan eksplorasi wilayah kontekstual berdasarkan fokus aktif,
              terpisah dari ranking skor.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-[11px] font-semibold text-white/65">
          Bukan ranking skor
        </span>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-white/10 bg-[#0c121e]/80 p-8 text-center text-sm text-white/55">
          Memuat data Alternatif Wilayah...
        </div>
      ) : !focus ? (
        <div className="rounded-3xl border border-white/10 bg-[#0c121e]/80 p-6 shadow-2xl backdrop-blur-2xl space-y-5 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">
                Pilih kecamatan fokus terlebih dahulu
              </h3>
              <p className="max-w-2xl text-xs leading-relaxed text-white/60">
                Belum ada kecamatan fokus dari profil maupun sesi eksplorasi.
                Pilih kecamatan di bawah ini atau buka peta untuk memilih
                kecamatan secara manual. Pilihan ini hanya berlaku selama sesi
                eksplorasi dan tidak mengubah profil.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-sm">
              <label
                htmlFor="alternatif-kecamatan-select"
                className="mb-1.5 block text-xs font-semibold text-white/70"
              >
                Pilih Kecamatan
              </label>
              <select
                id="alternatif-kecamatan-select"
                aria-label="Pilih kecamatan fokus alternatif"
                defaultValue=""
                onChange={(event) => handlePickFocus(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0d141c] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="">Pilih kecamatan...</option>
                {sortedOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    Kecamatan {option.nama}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={onGoToMap}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
            >
              Buka Peta Potensi Pasar
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="rounded-3xl border border-white/10 bg-[#0c121e]/80 p-5 shadow-2xl backdrop-blur-2xl space-y-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-400">
                  Wilayah Fokus
                </p>
                <h3 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Kecamatan {focus.item.nama}
                </h3>
                <p className="text-xs text-white/60">
                  {getFocusSourceSentence(focus)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {getFocusSourceName(focus.source)}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    dataValidated
                      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  {dataValidated
                    ? "Status data: Tervalidasi"
                    : "Status data: Belum tervalidasi"}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/5 bg-[#0f172a]/60 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                  Kelas Potensi
                </p>
                <div className="mt-2">
                  <span
                    className={`inline-flex rounded-xl border px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${classBadgeClass(
                      focus.item.kelas,
                    )}`}
                  >
                    {classLabel(focus.item.kelas)}
                  </span>
                </div>
                {!dataValidated && (
                  <p className="mt-2 text-[10px] leading-4 text-amber-200/70">
                    Ditampilkan sebagai data pengembangan, belum menjadi hasil
                    penelitian final.
                  </p>
                )}
              </div>
              <div className="rounded-2xl border border-white/5 bg-[#0f172a]/60 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                  Skor AHP
                </p>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-3xl font-black tracking-tight text-white">
                    {focus.item.skor}
                  </span>
                  <span className="text-xs font-bold text-white/30">/ 100</span>
                </div>
                {!dataValidated && (
                  <p className="mt-2 text-[10px] leading-4 text-amber-200/70">
                    Skor sementara ditampilkan dengan status belum tervalidasi,
                    bukan klaim hasil penelitian final.
                  </p>
                )}
              </div>
            </div>
          </div>

          {!dataValidated ? (
            <div className="rounded-3xl border border-amber-500/20 bg-amber-500/[0.05] p-6 shadow-2xl sm:p-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-white">
                    Alternatif Wilayah belum tersedia
                  </h3>
                  <p className="max-w-3xl text-xs leading-relaxed text-white/65">
                    Metadata status validasi data penelitian belum tersedia pada
                    kontrak data saat ini. Sesuai PRD, kartu alternatif tidak
                    ditampilkan sampai bobot AHP, normalisasi, kelas potensi,
                    dan data penelitian dinyatakan tervalidasi.
                  </p>
                  <p className="max-w-3xl text-xs leading-relaxed text-white/50">
                    Bagian ini tidak menampilkan simulasi atau rekomendasi
                    buatan. Anda tetap dapat menjelajahi 15 kecamatan melalui
                    Peta Potensi Pasar dan memilih kecamatan secara manual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToMap}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
              >
                Jelajahi Peta Potensi Pasar
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : alternatives.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#0c121e]/80 p-6 shadow-2xl sm:p-8 space-y-3">
              <div className="flex items-start gap-3">
                <Info
                  className="mt-0.5 h-5 w-5 shrink-0 text-white/50"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-white">
                    Tidak ada kandidat alternatif yang memenuhi kriteria
                  </h3>
                  <p className="max-w-2xl text-xs leading-relaxed text-white/60">
                    Tidak ditemukan kecamatan lain dengan kelas potensi yang
                    sesuai aturan dan titik representatif geometri yang valid.
                    Silakan jelajahi peta untuk memilih kecamatan lain secara
                    manual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToMap}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
              >
                Jelajahi Peta Potensi Pasar
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Kandidat Alternatif Terdekat
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/55">
                  {getFocusSourceSentence(focus)} Kandidat dipilih terpisah dari
                  ranking berdasarkan aturan kelas potensi dan kedekatan garis
                  lurus.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {alternatives.map((item) => (
                  <article
                    key={item.wilayah.id}
                    className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-[#0c121e]/85 p-5 shadow-xl backdrop-blur-xl"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-base font-bold text-white">
                        Kecamatan {item.wilayah.nama}
                      </h4>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${classBadgeClass(
                          item.wilayah.kelas,
                        )}`}
                      >
                        {classLabel(item.wilayah.kelas)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-white/40">
                          Skor AHP
                        </p>
                        <p className="mt-1 text-sm font-bold text-white">
                          {item.wilayah.skor}
                          <span className="text-[11px] font-normal text-white/35">
                            {" "}
                            / 100
                          </span>
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                        <p className="text-[10px] uppercase tracking-wider text-white/40">
                          Jarak garis lurus
                        </p>
                        <p className="mt-1 text-sm font-bold text-emerald-300">
                          ± {formatDistanceKm(item.jarakKm)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 flex-1 text-xs leading-relaxed text-white/60">
                      {item.alasan} Jarak dihitung dari titik representatif
                      geometri kecamatan, bukan jarak jalan atau waktu tempuh.
                    </p>

                    <button
                      type="button"
                      onClick={() => onOpenOnMap(item.wilayah.id)}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
                    >
                      Lihat di Peta
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-[11px] leading-relaxed text-white/50">
                Jarak menggunakan perhitungan Haversine dari titik representatif
                GeoJSON kecamatan. Nilai ini adalah perkiraan garis lurus, bukan
                jarak rute, waktu perjalanan, atau aksesibilitas nyata.
                Alternatif Wilayah bukan model AHP baru dan bukan bukti suatu
                kecamatan lebih menguntungkan.
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
