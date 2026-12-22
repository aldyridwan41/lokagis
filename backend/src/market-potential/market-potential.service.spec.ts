import { MarketPotentialService } from './market-potential.service.js';
import type { AhpWeightedOverlayService } from './ahp-weighted-overlay.service.js';
import type { WilayahDataService } from './wilayah-data.service.js';
import type { AnthropicAIService } from './anthropic-ai.service.js';

jest.mock('./ahp-weighted-overlay.service.js', () => ({
  AhpWeightedOverlayService: class AhpWeightedOverlayService {},
}));

jest.mock('./wilayah-data.service.js', () => ({
  WilayahDataService: class WilayahDataService {},
}));

jest.mock('./anthropic-ai.service.js', () => ({
  AnthropicAIService: class AnthropicAIService {},
}));

describe('MarketPotentialService.jelaskanDenganAI', () => {
  const createService = () => {
    let lastPrompt = '';
    const anthropicAI = {
      jelaskan: jest.fn((prompt: string) => {
        lastPrompt = prompt;
        return Promise.resolve('Penjelasan wilayah.');
      }),
    };
    const service = new MarketPotentialService(
      {} as AhpWeightedOverlayService,
      {} as WilayahDataService,
      anthropicAI as unknown as AnthropicAIService,
    );
    return { service, anthropicAI, getLastPrompt: () => lastPrompt };
  };

  it('meminta pengguna memilih kecamatan tanpa memanggil AI bila konteks kosong', async () => {
    const { service, anthropicAI } = createService();

    const result = await service.jelaskanDenganAI({
      pertanyaan: 'Bagaimana potensi wilayah ini?',
    });

    expect(anthropicAI.jelaskan).not.toHaveBeenCalled();
    expect(result.penjelasan).toMatch(/Belum ada kecamatan yang dipilih/i);
    expect(result.penjelasan).not.toMatch(/Panakkukang/i);
  });

  it('memakai konteks kecamatan yang dikirim dan tidak mengisi data hilang dengan angka karangan', async () => {
    const { service, anthropicAI, getLastPrompt } = createService();

    const result = await service.jelaskanDenganAI({
      kecamatan: 'Rappocini',
      pertanyaan: 'Apa arti skor ini?',
      indicators: ['kepadatan_penduduk'],
      ringkasanData: {
        kepadatanPenduduk: 12345,
        jumlahUmkmKompetitor: 120,
        poi: 45,
      },
      result: {
        potentialClass: 'tinggi',
        score: 78,
        rank: 3,
        insight: 'Skor tinggi.',
      },
    });

    expect(anthropicAI.jelaskan).toHaveBeenCalledTimes(1);
    const prompt = getLastPrompt();
    expect(prompt).toContain('Kecamatan: Rappocini');
    expect(prompt).toContain('12345 jiwa/km²');
    expect(prompt).toContain('78/100');
    expect(prompt).toContain('Aksesibilitas: tidak tersedia');
    expect(prompt).not.toMatch(/Panakkukang/i);
    expect(result).toEqual({ penjelasan: 'Penjelasan wilayah.' });
  });
});
