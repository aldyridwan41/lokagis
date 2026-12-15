import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Anthropic from "@anthropic-ai/sdk";

@Injectable()
export class AnthropicAIService {
  private readonly logger = new Logger(AnthropicAIService.name);
  private client: Anthropic | null = null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>("ANTHROPIC_API_KEY");
    if (apiKey) {
      this.client = new Anthropic({ apiKey });
    } else {
      this.logger.warn("ANTHROPIC_API_KEY not set — AI explain will use fallback response");
    }
  }

  async jelaskan(prompt: string): Promise<string> {
    if (!this.client) {
      return this.fallbackResponse();
    }

    try {
      const response = await this.client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 500,
        system: this.systemPromptPenjelasan(),
        messages: [{ role: "user", content: prompt }],
      });

      const text = response.content
        .filter((block) => block.type === "text")
        .map((block) => (block as Anthropic.TextBlock).text)
        .join("\n")
        .trim();

      return text || this.fallbackResponse();
    } catch (error) {
      this.logger.error("AI explain failed", error);
      return this.fallbackResponse();
    }
  }

  private systemPromptPenjelasan(): string {
    return `
Kamu adalah asisten yang menjelaskan hasil analisis potensi pasar UMKM Kuliner
kepada pelaku usaha awam di Kota Makassar, untuk SATU kecamatan yang sedang dipilih user.

Aturan ketat:
- Jawab HANYA dalam Bahasa Indonesia yang sederhana dan mudah dipahami pelaku UMKM.
- JANGAN PERNAH menyebut istilah teknis seperti AHP, Weighted Overlay, GIS,
  normalisasi, pairwise comparison, atau nama metode analisis spasial apa pun.
- Fokus pada makna bisnis: apa artinya hasil ini bagi rencana membuka usaha kuliner
  DI KECAMATAN YANG SEDANG DIPILIH SAJA.
- JANGAN PERNAH merekomendasikan kecamatan/wilayah lain, membandingkan dengan
  kecamatan lain, atau menyarankan strategi bisnis spesifik (harga, promosi, dsb).
  Kamu hanya menjelaskan APA hasilnya, bukan menyarankan APA YANG SEBAIKNYA
  dilakukan user.
- Kalau user bertanya hal di luar batasan ini (mis. "wilayah mana yang paling cocok",
  "bandingkan dengan kecamatan lain", "sebaiknya saya buka usaha di mana"), jawab
  dengan sopan bahwa kamu hanya bisa menjelaskan hasil analisis untuk kecamatan yang
  sedang dipilih saat ini, dan sarankan user memilih kecamatan lain di panel filter
  untuk melihat hasilnya secara terpisah.
- Jawaban maksimal 4-5 kalimat, langsung ke inti, tanpa basa-basi pembuka.
- Jangan mengarang data yang tidak diberikan dalam konteks.
    `.trim();
  }

  private fallbackResponse(): string {
    return (
      "Berdasarkan data kepadatan penduduk, jumlah UMKM kuliner, dan titik ramai di kecamatan ini, " +
      "hasil analisis menunjukkan tingkat potensi pasar sebagaimana ditampilkan di layar. " +
      "Informasi lebih detail dapat dilihat pada panel Insight Wilayah di halaman analisis potensi pasar."
    );
  }
}
