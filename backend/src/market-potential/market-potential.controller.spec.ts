import { MarketPotentialController } from './market-potential.controller.js';
import type { MarketPotentialService } from './market-potential.service.js';
import type { WilayahDataService } from './wilayah-data.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

jest.mock('./market-potential.service.js', () => ({
  MarketPotentialService: class MarketPotentialService {},
}));

jest.mock('./wilayah-data.service.js', () => ({
  WilayahDataService: class WilayahDataService {},
}));

describe('MarketPotentialController daftar kecamatan', () => {
  it('menyediakan 15 opsi kecamatan kanonik secara aditif', () => {
    const controller = new MarketPotentialController(
      {} as MarketPotentialService,
      {} as WilayahDataService,
    );

    const options = controller.getKecamatanOptions();

    expect(options).toHaveLength(15);
    expect(new Set(options.map((item) => item.id)).size).toBe(15);
    expect(options).toContainEqual({
      id: 'panakkukang',
      nama: 'Panakkukang',
    });
    expect(options).toContainEqual({
      id: 'ujung-pandang',
      nama: 'Ujung Pandang',
    });
    for (const option of options) {
      expect(option.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(option.nama.length).toBeGreaterThan(0);
    }
  });
});
