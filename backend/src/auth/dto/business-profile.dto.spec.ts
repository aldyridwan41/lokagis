import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UpdateBusinessProfileDto } from './business-profile.dto.js';
import {
  KECAMATAN_IDS,
  KECAMATAN_OPTIONS,
  findKecamatanById,
  findKecamatanByName,
} from '../../common/kecamatan-options.js';

const validationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

async function validateProfile(payload: Record<string, unknown>) {
  return validationPipe.transform(payload, {
    type: 'body',
    metatype: UpdateBusinessProfileDto,
  });
}

describe('Daftar kecamatan kanonik', () => {
  it('menyediakan 15 kecamatan dengan slug kanonik yang unik', () => {
    expect(KECAMATAN_OPTIONS).toHaveLength(15);
    expect(KECAMATAN_IDS).toHaveLength(15);
    expect(new Set(KECAMATAN_IDS).size).toBe(15);

    for (const option of KECAMATAN_OPTIONS) {
      expect(option.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(findKecamatanById(option.id)).toEqual(option);
      expect(findKecamatanByName(option.nama)).toEqual(option);
    }
  });

  it('menolak ID yang tidak ada di daftar kanonik', () => {
    expect(findKecamatanById('Panakkukang')).toBeNull();
    expect(findKecamatanById('local-panakkukang')).toBeNull();
    expect(findKecamatanById('tidak-ada')).toBeNull();
  });
});

describe('UpdateBusinessProfileDto', () => {
  it('menerima payload profil baru yang lengkap', async () => {
    const result = (await validateProfile({
      memilikiUsahaKuliner: true,
      namaUsaha: 'Dapur Nurul',
      kecamatanUsahaId: 'panakkukang',
      kecamatanDiminatiId: 'rappocini',
      alamatRumah: 'Jl. A. P. Pettarani No. 12',
      kecamatanDomisiliId: 'tamalanrea',
    })) as UpdateBusinessProfileDto;

    expect(result).toBeInstanceOf(UpdateBusinessProfileDto);
    expect(result.memilikiUsahaKuliner).toBe(true);
    expect(result.kecamatanUsahaId).toBe('panakkukang');
    expect(result.kecamatanDiminatiId).toBe('rappocini');
    expect(result.kecamatanDomisiliId).toBe('tamalanrea');
  });

  it('menerima field opsional yang tidak diisi atau kosong', async () => {
    const result = (await validateProfile({
      memilikiUsahaKuliner: false,
      namaUsaha: '   ',
      kecamatanUsahaId: '',
      kecamatanDiminatiId: '   ',
      alamatRumah: '',
      kecamatanDomisiliId: '',
    })) as UpdateBusinessProfileDto;

    expect(result.memilikiUsahaKuliner).toBe(false);
    expect(result.namaUsaha).toBeNull();
    expect(result.kecamatanUsahaId).toBeNull();
    expect(result.kecamatanDiminatiId).toBeNull();
    expect(result.alamatRumah).toBeNull();
    expect(result.kecamatanDomisiliId).toBeNull();
  });

  it('tetap menerima payload legacy yang dipakai frontend lama', async () => {
    const result = (await validateProfile({
      namaUsaha: 'Dapur Lama',
      alamatUsaha: 'Jl. Pettarani',
      kecamatanUsaha: 'Panakkukang',
      belumMemilikiLokasi: false,
    })) as UpdateBusinessProfileDto;

    expect(result.namaUsaha).toBe('Dapur Lama');
    expect(result.alamatUsaha).toBe('Jl. Pettarani');
    expect(result.kecamatanUsaha).toBe('Panakkukang');
    expect(result.belumMemilikiLokasi).toBe(false);
  });

  it('menolak ID kecamatan yang tidak valid pada semua field kecamatan', async () => {
    for (const field of [
      'kecamatanUsahaId',
      'kecamatanDiminatiId',
      'kecamatanDomisiliId',
    ]) {
      await expect(
        validateProfile({
          memilikiUsahaKuliner: true,
          [field]: 'Panakkukang',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        validateProfile({
          memilikiUsahaKuliner: true,
          [field]: 'local-panakkukang',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('menolak field kategori/jenis usaha yang tidak diizinkan', async () => {
    await expect(
      validateProfile({
        memilikiUsahaKuliner: true,
        jenisUsaha: 'kafe',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      validateProfile({
        memilikiUsahaKuliner: true,
        kategoriUsaha: 'restoran',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('menolak tipe boolean yang salah', async () => {
    await expect(
      validateProfile({ memilikiUsahaKuliner: 'ya' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      validateProfile({ belumMemilikiLokasi: 'tidak' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
