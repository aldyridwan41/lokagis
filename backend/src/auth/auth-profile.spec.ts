import { BadRequestException } from '@nestjs/common';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import type { UpdateBusinessProfileDto } from './dto/business-profile.dto.js';
import type { AuthRateLimitService } from './auth-rate-limit.service.js';
import type { EmailVerificationService } from './email-verification.service.js';
import type { GoogleOAuthService } from './google-oauth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import type { MailService } from './mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

type LocalStoreMock = {
  findById: jest.Mock;
  saveBusinessProfile: jest.Mock;
};

function createAuthService() {
  const userFindUnique = jest.fn();
  const upsert = jest.fn();
  const userUpdate = jest.fn();

  const tx = {
    businessProfile: { upsert },
    user: { update: userUpdate },
  };

  const prismaMock = {
    user: { findUnique: userFindUnique },
    $transaction: jest.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) =>
        callback(tx),
    ),
  };

  const service = new AuthService(
    prismaMock as unknown as PrismaService,
    {} as JwtService,
    {} as MailService,
    {} as EmailVerificationService,
    {} as AuthRateLimitService,
    {} as GoogleOAuthService,
  );

  const localStore: LocalStoreMock = {
    findById: jest.fn(),
    saveBusinessProfile: jest.fn(),
  };
  (
    service as unknown as {
      localStore: LocalStoreMock;
    }
  ).localStore = localStore;

  return {
    service,
    userFindUnique,
    upsert,
    userUpdate,
    localStore,
  };
}

describe('AuthService profil lokasi', () => {
  const originalAuthLocalFallback = process.env.AUTH_LOCAL_FALLBACK;
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalAuthLocalFallback === undefined) {
      delete process.env.AUTH_LOCAL_FALLBACK;
    } else {
      process.env.AUTH_LOCAL_FALLBACK = originalAuthLocalFallback;
    }
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it('menyimpan aturan profil baru dengan field lengkap', async () => {
    const { service, userFindUnique, upsert, userUpdate } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: true,
      namaUsaha: '  Dapur Nurul  ',
      kecamatanUsahaId: 'panakkukang',
      kecamatanDiminatiId: 'rappocini',
      alamatRumah: '  Jl. A. P. Pettarani No. 12  ',
      kecamatanDomisiliId: 'tamalanrea',
    } as UpdateBusinessProfileDto);

    expect(upsert).toHaveBeenCalledWith({
      where: { userId: 'user-auth' },
      create: {
        userId: 'user-auth',
        namaUsaha: 'Dapur Nurul',
        alamatUsaha: null,
        kecamatanUsaha: 'Panakkukang',
        belumMemilikiLokasi: false,
        memilikiUsahaKuliner: true,
        kecamatanUsahaId: 'panakkukang',
        kecamatanDiminatiId: 'rappocini',
        kecamatanDomisiliId: 'tamalanrea',
        alamatRumah: 'Jl. A. P. Pettarani No. 12',
      },
      update: {
        namaUsaha: 'Dapur Nurul',
        alamatUsaha: null,
        kecamatanUsaha: 'Panakkukang',
        belumMemilikiLokasi: false,
        memilikiUsahaKuliner: true,
        kecamatanUsahaId: 'panakkukang',
        kecamatanDiminatiId: 'rappocini',
        kecamatanDomisiliId: 'tamalanrea',
        alamatRumah: 'Jl. A. P. Pettarani No. 12',
      },
    });
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: 'user-auth' },
      data: { hasCompletedBusinessProfile: true },
    });
    expect(result).toEqual({
      hasCompletedBusinessProfile: true,
      profile: {
        namaUsaha: 'Dapur Nurul',
        alamatUsaha: null,
        kecamatanUsaha: 'Panakkukang',
        belumMemilikiLokasi: false,
        memilikiUsahaKuliner: true,
        kecamatanUsahaId: 'panakkukang',
        kecamatanDiminatiId: 'rappocini',
        kecamatanDomisiliId: 'tamalanrea',
        alamatRumah: 'Jl. A. P. Pettarani No. 12',
      },
    });
  });

  it('mengizinkan nama usaha dan kecamatan lokasi usaha kosong', async () => {
    const { service, userFindUnique, upsert } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: true,
    } as UpdateBusinessProfileDto);

    expect(upsert).toHaveBeenCalledTimes(1);
    expect(result.profile).toMatchObject({
      namaUsaha: null,
      kecamatanUsahaId: null,
      kecamatanUsaha: null,
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: true,
    });
  });

  it('membersihkan lokasi usaha jika pengguna belum memiliki usaha', async () => {
    const { service, userFindUnique, upsert } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: false,
      namaUsaha: 'Warung Uji',
      kecamatanUsahaId: 'panakkukang',
      kecamatanDiminatiId: 'tallo',
      alamatRumah: 'Jl. Rumah',
      kecamatanDomisiliId: 'wajo',
    } as UpdateBusinessProfileDto);

    expect(upsert.mock.calls[0][0].update).toMatchObject({
      namaUsaha: null,
      alamatUsaha: null,
      kecamatanUsaha: null,
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: false,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: 'tallo',
      kecamatanDomisiliId: 'wajo',
      alamatRumah: 'Jl. Rumah',
    });
    expect(result.profile.kecamatanUsahaId).toBeNull();
  });

  it('mewajibkan kecamatan domisili jika alamat rumah diisi', async () => {
    const { service, userFindUnique, upsert } = createAuthService();

    await expect(
      service.updateBusinessProfile('user-auth', {
        memilikiUsahaKuliner: true,
        alamatRumah: 'Jl. Pettarani',
        kecamatanDomisiliId: null,
      } as UpdateBusinessProfileDto),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(userFindUnique).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('mengizinkan domisili tanpa alamat rumah dan menolak alamat kosong sebagai alamat terisi', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const withDomicile = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: true,
      kecamatanDomisiliId: 'wajo',
    } as UpdateBusinessProfileDto);
    expect(withDomicile.profile.kecamatanDomisiliId).toBe('wajo');
    expect(withDomicile.profile.alamatRumah).toBeNull();

    const emptyAddress = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: true,
      alamatRumah: '   ',
    } as UpdateBusinessProfileDto);
    expect(emptyAddress.profile.alamatRumah).toBeNull();
    expect(emptyAddress.profile.kecamatanDomisiliId).toBeNull();
  });

  it('tidak menebak kecamatan dari teks alamat atau fallback Panakkukang', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      memilikiUsahaKuliner: true,
      alamatRumah: 'Jl. Boulevard Panakkukang',
      kecamatanDomisiliId: 'panakkukang',
    } as UpdateBusinessProfileDto);

    expect(result.profile.kecamatanUsahaId).toBeNull();
    expect(result.profile.kecamatanUsaha).toBeNull();
    expect(result.profile.kecamatanDomisiliId).toBe('panakkukang');
  });

  it('menolak ID kecamatan yang tidak valid di semua field', async () => {
    const { service, userFindUnique } = createAuthService();

    for (const field of [
      'kecamatanUsahaId',
      'kecamatanDiminatiId',
      'kecamatanDomisiliId',
    ]) {
      await expect(
        service.updateBusinessProfile('user-auth', {
          memilikiUsahaKuliner: true,
          [field]: 'tidak-ada',
        } as UpdateBusinessProfileDto),
      ).rejects.toBeInstanceOf(BadRequestException);
    }

    expect(userFindUnique).not.toHaveBeenCalled();
  });

  it('mempertahankan kompatibilitas payload legacy tanpa menafsirkan status usaha', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      namaUsaha: 'Dapur Lama',
      alamatUsaha: 'Jl. Pettarani',
      kecamatanUsaha: 'Panakkukang',
      belumMemilikiLokasi: false,
    } as UpdateBusinessProfileDto);

    expect(result.profile).toEqual({
      namaUsaha: 'Dapur Lama',
      alamatUsaha: 'Jl. Pettarani',
      kecamatanUsaha: 'Panakkukang',
      belumMemilikiLokasi: false,
      memilikiUsahaKuliner: null,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: null,
      kecamatanDomisiliId: null,
      alamatRumah: null,
    });
  });

  it('tidak memakai belumMemilikiLokasi sebagai status kepemilikan usaha', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: true,
      namaUsaha: 'Usaha Aktif',
    } as UpdateBusinessProfileDto);

    expect(result.profile.memilikiUsahaKuliner).toBe(true);
    expect(result.profile.namaUsaha).toBe('Usaha Aktif');
    expect(result.profile.belumMemilikiLokasi).toBe(true);
  });

  it('tidak menyimpan placeholder legacy sebagai data kecamatan', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({ id: 'user-auth' });

    const result = await service.updateBusinessProfile('user-auth', {
      namaUsaha: 'Usaha Kuliner Baru',
      alamatUsaha: 'Belum Memiliki Lokasi Usaha',
      kecamatanUsaha: 'Belum Ditentukan',
      belumMemilikiLokasi: true,
    } as UpdateBusinessProfileDto);

    expect(result.profile).toEqual({
      namaUsaha: null,
      alamatUsaha: null,
      kecamatanUsaha: null,
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: null,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: null,
      kecamatanDomisiliId: null,
      alamatRumah: null,
    });
  });

  it('menolak nama kecamatan legacy yang tidak valid saat belumMemilikiLokasi false', async () => {
    const { service } = createAuthService();

    await expect(
      service.updateBusinessProfile('user-auth', {
        namaUsaha: 'Dapur Lama',
        alamatUsaha: 'Jl. Pettarani',
        kecamatanUsaha: 'Kecamatan Fiktif',
        belumMemilikiLokasi: false,
      } as UpdateBusinessProfileDto),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('mengembalikan profil user lama tanpa mengubah belumMemilikiLokasi menjadi status usaha', async () => {
    const { service, userFindUnique } = createAuthService();
    userFindUnique.mockResolvedValue({
      id: 'user-old',
      fullName: 'Pengguna Lama',
      email: 'lama@example.com',
      plan: 'free',
      hasCompletedBusinessProfile: true,
      businessProfile: {
        namaUsaha: 'Usaha Lama',
        alamatUsaha: 'Jl. Lama',
        kecamatanUsaha: 'Panakkukang',
        belumMemilikiLokasi: true,
        memilikiUsahaKuliner: null,
        kecamatanUsahaId: null,
        kecamatanDiminatiId: null,
        kecamatanDomisiliId: null,
        alamatRumah: null,
      },
    });

    const result = await service.getMe('user-old');

    expect(result.user.businessProfile).toEqual({
      namaUsaha: 'Usaha Lama',
      alamatUsaha: 'Jl. Lama',
      kecamatanUsaha: 'Panakkukang',
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: null,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: null,
      kecamatanDomisiliId: null,
      alamatRumah: null,
    });
    expect(result.user.businessProfile?.memilikiUsahaKuliner).toBeNull();
    expect(result.user.hasCompletedBusinessProfile).toBe(true);

    const selectArg = userFindUnique.mock.calls[0][0];
    expect(selectArg.select.businessProfile.select).toMatchObject({
      memilikiUsahaKuliner: true,
      kecamatanUsahaId: true,
      kecamatanDiminatiId: true,
      kecamatanDomisiliId: true,
      alamatRumah: true,
    });
  });

  it('menormalkan profil local fallback lama yang belum memiliki field baru', async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_LOCAL_FALLBACK = 'true';
    const { service, userFindUnique, localStore } = createAuthService();
    userFindUnique.mockImplementation(async () => {
      throw new Error('connect ECONNREFUSED');
    });
    localStore.findById.mockResolvedValue({
      id: 'user-local',
      fullName: 'Pengguna Lokal',
      email: 'lokal@example.com',
      plan: 'free',
      createdAt: new Date().toISOString(),
      hasCompletedBusinessProfile: true,
      businessProfile: {
        namaUsaha: 'Usaha Lama',
        alamatUsaha: 'Jl. Lama',
        kecamatanUsaha: 'Panakkukang',
        belumMemilikiLokasi: true,
      },
    });

    const me = await service.getMe('user-local');
    expect(me.user.businessProfile).toEqual({
      namaUsaha: 'Usaha Lama',
      alamatUsaha: 'Jl. Lama',
      kecamatanUsaha: 'Panakkukang',
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: null,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: null,
      kecamatanDomisiliId: null,
      alamatRumah: null,
    });

    const profile = await service.getBusinessProfile('user-local');
    expect(profile.profile?.memilikiUsahaKuliner).toBeNull();
    expect(profile.profile?.kecamatanUsahaId).toBeNull();
  });

  it('menyimpan field baru melalui local fallback', async () => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_LOCAL_FALLBACK = 'true';
    const { service, userFindUnique, localStore } = createAuthService();
    userFindUnique.mockImplementation(async () => {
      throw new Error('connect ECONNREFUSED');
    });
    localStore.saveBusinessProfile.mockResolvedValue({ id: 'user-local' });

    const result = await service.updateBusinessProfile('user-local', {
      memilikiUsahaKuliner: true,
      kecamatanUsahaId: 'panakkukang',
      kecamatanDiminatiId: 'rappocini',
      alamatRumah: 'Jl. Rumah',
      kecamatanDomisiliId: 'tamalanrea',
    } as UpdateBusinessProfileDto);

    expect(localStore.saveBusinessProfile).toHaveBeenCalledWith(
      'user-local',
      expect.objectContaining({
        memilikiUsahaKuliner: true,
        kecamatanUsahaId: 'panakkukang',
        kecamatanDiminatiId: 'rappocini',
        kecamatanDomisiliId: 'tamalanrea',
        alamatRumah: 'Jl. Rumah',
      }),
    );
    expect(result.hasCompletedBusinessProfile).toBe(true);
  });

  it('melindungi endpoint profil dengan JwtAuthGuard dan memakai userId dari request', async () => {
    const methods = ['getMe', 'getBusinessProfile', 'updateBusinessProfile'] as const;
    for (const method of methods) {
      expect(
        Reflect.getMetadata('__guards__', AuthController.prototype[method]),
      ).toEqual([JwtAuthGuard]);
    }

    const authService = {
      getMe: jest.fn().mockResolvedValue({ authenticated: true }),
      getBusinessProfile: jest
        .fn()
        .mockResolvedValue({ hasCompletedBusinessProfile: true, profile: null }),
      updateBusinessProfile: jest
        .fn()
        .mockResolvedValue({ hasCompletedBusinessProfile: true, profile: null }),
    };
    const controller = new AuthController(
      authService as unknown as AuthService,
      { get: jest.fn() } as unknown as ConfigService,
    );

    const meRequest = {
      user: { userId: 'user-from-jwt', email: 'jwt@example.com' },
      body: { userId: 'user-from-body' },
    } as unknown as Parameters<AuthController['getMe']>[0];

    await controller.getMe(meRequest);
    expect(authService.getMe).toHaveBeenCalledWith('user-from-jwt');

    await controller.getBusinessProfile(meRequest);
    expect(authService.getBusinessProfile).toHaveBeenCalledWith('user-from-jwt');

    const dto = {
      memilikiUsahaKuliner: true,
    } as UpdateBusinessProfileDto;
    await controller.updateBusinessProfile(meRequest, dto);
    expect(authService.updateBusinessProfile).toHaveBeenCalledWith(
      'user-from-jwt',
      dto,
    );
  });
});
