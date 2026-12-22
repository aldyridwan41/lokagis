import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import type { AuthRateLimitService } from './auth-rate-limit.service.js';
import type { EmailVerificationService } from './email-verification.service.js';
import type { GoogleOAuthService } from './google-oauth.service.js';
import type { MailService } from './mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

function createVerificationService() {
  const userFindUnique = jest.fn();
  const userCreate = jest.fn();
  const userDeleteMany = jest.fn().mockResolvedValue({ count: 1 });
  const consumeToken = jest.fn();
  const issueToken = jest.fn();
  const getLatestToken = jest.fn().mockResolvedValue(null);
  const countRequestsSince = jest.fn().mockResolvedValue(0);
  const discardToken = jest.fn().mockResolvedValue(undefined);
  const assertRegisterAllowed = jest.fn();
  const assertMagicLinkVerifyAllowed = jest.fn();
  const assertResendAllowed = jest.fn();
  const recordResendCooldown = jest.fn();
  const sendVerificationEmail = jest.fn().mockResolvedValue(undefined);
  const sendLoginEmail = jest.fn().mockResolvedValue(undefined);
  const signAsync = jest.fn().mockResolvedValue('signed-session-token');
  const getFrontendUrl = jest.fn().mockReturnValue('http://localhost:3000');

  const prismaMock = {
    user: {
      findUnique: userFindUnique,
      create: userCreate,
      deleteMany: userDeleteMany,
    },
  };
  const mailMock = { sendVerificationEmail, sendLoginEmail };
  const verificationMock = {
    consumeToken,
    issueToken,
    getLatestToken,
    countRequestsSince,
    discardToken,
  };
  const rateLimitMock = {
    assertRegisterAllowed,
    assertMagicLinkVerifyAllowed,
    assertResendAllowed,
    recordResendCooldown,
  };
  const googleMock = {
    getFrontendUrl,
    consumeState: jest.fn(),
    exchangeCodeAndVerify: jest.fn(),
  };

  const service = new AuthService(
    prismaMock as unknown as PrismaService,
    { signAsync } as unknown as JwtService,
    mailMock as unknown as MailService,
    verificationMock as unknown as EmailVerificationService,
    rateLimitMock as unknown as AuthRateLimitService,
    googleMock as unknown as GoogleOAuthService,
  );

  return {
    service,
    userFindUnique,
    userCreate,
    userDeleteMany,
    consumeToken,
    issueToken,
    getLatestToken,
    countRequestsSince,
    discardToken,
    assertMagicLinkVerifyAllowed,
    assertRegisterAllowed,
    sendVerificationEmail,
    sendLoginEmail,
    signAsync,
  };
}

describe('AuthService verifikasi magic link dan pendaftaran', () => {
  it('memverifikasi token sekali pakai dan membuat sesi pengguna', async () => {
    const context = createVerificationService();
    context.consumeToken.mockResolvedValue({
      id: 'user-1',
      fullName: 'Pengguna LokaGIS',
      email: 'user@example.com',
      plan: 'free',
      emailVerifiedAt: new Date(),
      hasCompletedBusinessProfile: false,
      businessProfile: null,
      sessionVersion: 0,
    });

    const result = await context.service.verifyMagicLink(
      'raw-magic-token',
      '127.0.0.1',
    );

    expect(context.assertMagicLinkVerifyAllowed).toHaveBeenCalledWith(
      '127.0.0.1',
    );
    expect(context.consumeToken).toHaveBeenCalledWith('raw-magic-token');
    expect(context.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'user@example.com',
      ver: 0,
    });
    expect(result.accessToken).toBe('signed-session-token');
    expect(result.user).toMatchObject({
      id: 'user-1',
      email: 'user@example.com',
      hasCompletedBusinessProfile: false,
      businessProfile: null,
    });
  });

  it('meneruskan error token kedaluwarsa/terpakai tanpa membuat sesi', async () => {
    const context = createVerificationService();
    context.consumeToken.mockRejectedValue(
      new BadRequestException({
        code: 'MAGIC_LINK_EXPIRED',
        message: 'Tautan kedaluwarsa',
      }),
    );

    await expect(
      context.service.verifyMagicLink('raw-token', '127.0.0.1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(context.signAsync).not.toHaveBeenCalled();
  });

  it('pendaftaran baru mengirim email verifikasi dengan tautan fragment sekali pakai', async () => {
    const context = createVerificationService();
    context.userFindUnique.mockResolvedValue(null);
    context.userCreate.mockResolvedValue({
      id: 'user-baru',
      fullName: 'Pengguna Baru',
      email: 'baru@example.com',
      emailVerifiedAt: null,
    });
    context.issueToken.mockResolvedValue({
      id: 'token-id',
      token: 'raw_registration_token',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    const result = await context.service.register(
      { fullName: '  Pengguna Baru  ', email: 'Baru@Example.com' },
      '127.0.0.1',
    );

    expect(result).toEqual({
      requiresEmailVerification: true,
      email: 'baru@example.com',
    });
    expect(context.userCreate).toHaveBeenCalledWith({
      data: {
        fullName: 'Pengguna Baru',
        email: 'baru@example.com',
        passwordHash: null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        emailVerifiedAt: true,
      },
    });
    expect(context.sendVerificationEmail).toHaveBeenCalledWith(
      'baru@example.com',
      'Pengguna Baru',
      'http://localhost:3000/auth/verify-email#token=raw_registration_token',
    );
    expect(context.sendLoginEmail).not.toHaveBeenCalled();
  });

  it('email duplikat saat pendaftaran tidak membocorkan status akun dan tidak membuat akun baru', async () => {
    const context = createVerificationService();
    context.userFindUnique.mockResolvedValue({
      id: 'user-lama',
      fullName: 'Pengguna Lama',
      email: 'lama@example.com',
      emailVerifiedAt: new Date(),
    });
    context.getLatestToken.mockResolvedValue(null);
    context.countRequestsSince.mockResolvedValue(0);
    context.issueToken.mockResolvedValue({
      id: 'token-lama',
      token: 'raw_login_token_lama',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    const result = await context.service.register(
      { fullName: 'Nama Lain', email: 'lama@example.com' },
      '127.0.0.1',
    );

    expect(result).toEqual({
      requiresEmailVerification: true,
      email: 'lama@example.com',
    });
    expect(context.userCreate).not.toHaveBeenCalled();
    expect(context.sendLoginEmail).toHaveBeenCalledWith(
      'lama@example.com',
      'Pengguna Lama',
      'http://localhost:3000/auth/verify-email#token=raw_login_token_lama',
    );
    expect(context.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('kegagalan provider saat pendaftaran membuang token dan pengguna belum terverifikasi', async () => {
    const context = createVerificationService();
    context.userFindUnique.mockResolvedValue(null);
    context.userCreate.mockResolvedValue({
      id: 'user-baru',
      fullName: 'Pengguna Baru',
      email: 'baru@example.com',
      emailVerifiedAt: null,
    });
    context.issueToken.mockResolvedValue({
      id: 'token-id',
      token: 'raw_registration_token',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    context.sendVerificationEmail.mockRejectedValue(
      new ServiceUnavailableException(
        'Gagal mengirim email verifikasi. Silakan coba lagi.',
      ),
    );

    await expect(
      context.service.register(
        { fullName: 'Pengguna Baru', email: 'baru@example.com' },
        '127.0.0.1',
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(context.discardToken).toHaveBeenCalledWith('token-id');
    expect(context.userDeleteMany).toHaveBeenCalledWith({
      where: { id: 'user-baru', emailVerifiedAt: null },
    });
  });
});
