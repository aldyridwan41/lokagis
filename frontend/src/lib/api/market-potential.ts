import type {
  AnalysisRequestPayload,
  AnalysisResponsePayload,
  AnalysisContextForAI,
  OverviewResponsePayload,
} from "@/lib/types/analisis-pasar";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export async function getMarketPotentialOverview(): Promise<OverviewResponsePayload> {
  const res = await fetch(`${BASE_URL}/market-potential/overview`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Gagal memuat overview potensi pasar (HTTP ${res.status}): ${body}`,
    );
  }

  return res.json();
}

export async function analisisPotensiPasar(
  payload: AnalysisRequestPayload,
): Promise<AnalysisResponsePayload> {
  const res = await fetch(`${BASE_URL}/market-potential/analisis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Gagal memuat analisis potensi pasar (HTTP ${res.status}): ${body}`,
    );
  }

  return res.json();
}

export async function jelaskanDenganAI(
  context: AnalysisContextForAI,
): Promise<{ penjelasan: string }> {
  const res = await fetch(`${BASE_URL}/market-potential/jelaskan-ai`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      kecamatan: context.kecamatan?.nama ?? "Panakkukang",
      pertanyaan: context.pertanyaan,
      indicators: context.indicators,
      ringkasanData: context.ringkasanData,
      result: context.result,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Gagal memuat penjelasan AI (HTTP ${res.status}): ${body}`,
    );
  }

  return res.json();
}
