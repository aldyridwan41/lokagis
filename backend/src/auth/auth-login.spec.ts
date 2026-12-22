import {
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { AuthRateLimitService } from './auth-rate-limit.service.js';
import type { EmailVerificationService } from './email-verification.service.js';
import type { GoogleOAuthService } from './google-oauth.service.js';
import type { MailService } from './mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

function createLoginService() {
  const userFindUnique = jest.fn();
  const issueToken = jest.fn();
  const getLatestToken = jest.fn();
  const countRequestsSince = jest.fn();
  const discardToken = jest.fn();
  const assertResendAllowed = jest.fn();
  const recordResendCooldown = jest.fn();
  const sendLoginEmail = jest.fn();
  const sendVerificationEmail = jest.fn();
  const getFrontendUrl = jest.fn().mockReturnValue('http://localhost:3000');

  const prismaMock = {
    user: { findUnique: userFindUnique },
  };
  const mailMock = { sendLoginEmail, sendVerificationEmail };
  const emailVerificationMock = {
    issueToken,
    getLatestToken,
    countRequestsSince,
    discardToken,
  };
  const rateLimitMock = {
    assertResendAllowed,
    recordResendCooldown,
  };
  const googleMock = { getFrontendUrl };

  const service = new AuthService(
    prismaMock as unknown as PrismaService,
    {} as JwtService,
    mailMock as unknown as MailService,
    emailVerificationMock as unknown as EmailVerificationService,
    rateLimitMock as unknown as AuthRateLimitService,
    googleMock as unknown as GoogleOAuthService,
  );

  return {
    service,
    userFindUnique,
    issueToken,
    getLatestToken,
    countRequestsSince,
    discardToken,
    assertResendAllowed,
    recordResendCooldown,
    sendLoginEmail,
    sendVerificationEmail,
  };
}

describe('AuthService login magic link', () => {
  it('mengembalikan respons generik untuk email yang tidak terdaftar', async () => {
    const { service, userFindUnique, sendLoginEmail, sendVerificationEmail } =
      createLoginService();
    userFindUnique.mockResolvedValue(null);

    const result = await service.login(
      { email: 'tidak-terdaftar@example.com' } as LoginDto,
      '127.0.0.1',
    );

    expect(result).toEqual({
      success: true,
      message: 'Jika email terdaftar, tautan telah dikirim ke email Anda.',
    });
    expect(sendLoginEmail).not.toHaveBeenCalled();
    expect(sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('memanggil email provider untuk pengguna terdaftar', async () => {
    const mocks = createLoginService();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-login',
      fullName: 'Pengguna Login',
      email: 'login@example.com',
      emailVerifiedAt: new Date(),
    });
    mocks.getLatestToken.mockResolvedValue(null);
    mocks.countRequestsSince.mockResolvedValue(0);
    mocks.issueToken.mockResolvedValue({
      id: 'token-id',
      token: 'raw-token-not-logged',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    mocks.sendLoginEmail.mockResolvedValue(undefined);

    const result = await mocks.service.login(
      { email: 'login@example.com' } as LoginDto,
      '127.0.0.1',
    );

    expect(result.success).toBe(true);
    expect(mocks.sendLoginEmail).toHaveBeenCalledTimes(1);
    expect(mocks.sendLoginEmail).toHaveBeenCalledWith(
      'login@example.com',
      'Pengguna Login',
      expect.stringContaining('/auth/verify-email#token='),
    );
  });

  it('meneruskan error email provider sebagai 503 yang jelas dan membuang token', async () => {
    const mocks = createLoginService();
    mocks.userFindUnique.mockResolvedValue({
      id: 'user-login',
      fullName: 'Pengguna Login',
      email: 'login@example.com',
      emailVerifiedAt: new Date(),
    });
    mocks.getLatestToken.mockResolvedValue(null);
    mocks.countRequestsSince.mockResolvedValue(0);
    mocks.issueToken.mockResolvedValue({
      id: 'token-id',
      token: 'raw-token-not-logged',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    mocks.sendLoginEmail.mockRejectedValue(
      new ServiceUnavailableException(
        'Gagal mengirim email tautan masuk. Silakan coba lagi.',
      ),
    );
    mocks.discardToken.mockResolvedValue(undefined);

    await expect(
      mocks.service.login(
        { email: 'login@example.com' } as LoginDto,
        '127.0.0.1',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'Gagal mengirim email tautan masuk. Silakan coba lagi.',
    });

    expect(mocks.discardToken).toHaveBeenCalledWith('token-id');
    expect(mocks.sendLoginEmail).toHaveBeenCalledTimes(1);
  });

  it('tetap meneruskan 429 rate limit dengan pesan yang jelas', async () => {
    const mocks = createLoginService();
    mocks.assertResendAllowed.mockImplementation(() => {
      throw new HttpException(
        'Tunggu 60 detik sebelum meminta tautan baru.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    });

    await expect(
      mocks.service.login(
        { email: 'login@example.com' } as LoginDto,
        '127.0.0.1',
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
      message: 'Tunggu 60 detik sebelum meminta tautan baru.',
    });
  });
});
