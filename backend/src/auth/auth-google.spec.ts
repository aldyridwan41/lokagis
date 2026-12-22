/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import type { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { GoogleOAuthFlowError } from './google-oauth.service.js';
import type { AuthRateLimitService } from './auth-rate-limit.service.js';
import type { EmailVerificationService } from './email-verification.service.js';
import type {
  GoogleIdentity,
  GoogleOAuthService,
} from './google-oauth.service.js';
import type { MailService } from './mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

const googleIdentity: GoogleIdentity = {
  provider: 'google',
  providerUserId: 'google-sub-1',
  email: 'google@example.com',
  fullName: 'Pengguna Google',
};

function createGoogleService() {
  const oAuthIdentityFindUnique = jest.fn();
  const userFindUnique = jest.fn();
  const userUpdate = jest.fn();
  const userCreate = jest.fn();
  const oAuthIdentityCreate = jest.fn();
  const tx = {
    user: { create: userCreate },
    oAuthIdentity: { create: oAuthIdentityCreate },
  };
  const transaction = jest.fn((callback: (client: typeof tx) => unknown) =>
    Promise.resolve(callback(tx)),
  );

  const prismaMock = {
    oAuthIdentity: { findUnique: oAuthIdentityFindUnique },
    user: { findUnique: userFindUnique, update: userUpdate },
    $transaction: transaction,
  };
  const jwtMock = { signAsync: jest.fn().mockResolvedValue('signed-token') };
  const mailMock = {
    sendLoginEmail: jest.fn(),
    sendVerificationEmail: jest.fn(),
  };
  const googleMock = {
    getFrontendUrl: jest.fn().mockReturnValue('http://localhost:3000'),
    consumeState: jest.fn(),
    exchangeCodeAndVerify: jest.fn(),
  };

  const service = new AuthService(
    prismaMock as unknown as PrismaService,
    jwtMock as unknown as JwtService,
    mailMock as unknown as MailService,
    {} as EmailVerificationService,
    {} as AuthRateLimitService,
    googleMock as unknown as GoogleOAuthService,
  );

  return {
    service,
    oAuthIdentityFindUnique,
    userFindUnique,
    userUpdate,
    userCreate,
    oAuthIdentityCreate,
    transaction,
    jwtMock,
    mailMock,
    googleMock,
  };
}

function prepareState(context: ReturnType<typeof createGoogleService>) {
  context.googleMock.consumeState.mockResolvedValue({
    codeVerifier: 'verifier',
    nonce: 'nonce',
    mode: 'login',
  });
  context.googleMock.exchangeCodeAndVerify.mockResolvedValue(googleIdentity);
}

describe('AuthService Google OAuth callback', () => {
  it('membuat akun Google baru, sesi, dan langsung mengarahkan ke /dashboard', async () => {
    const context = createGoogleService();
    prepareState(context);
    context.oAuthIdentityFindUnique.mockResolvedValue(null);
    context.userFindUnique.mockResolvedValue(null);
    const now = new Date();
    context.userCreate.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: 'user-baru',
          plan: 'free',
          sessionVersion: 0,
          hasCompletedBusinessProfile: false,
          businessProfile: null,
          ...data,
          emailVerifiedAt: now,
        }),
    );
    context.oAuthIdentityCreate.mockResolvedValue({});

    const result = await context.service.handleGoogleCallback({
      code: 'auth-code',
      state: 'state-1',
      cookieState: 'state-1',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.redirectUrl).toBe(
      'http://localhost:3000/dashboard?newAccount=1',
    );
    expect(context.userCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: googleIdentity.email,
          emailVerifiedAt: expect.any(Date),
        }),
      }),
    );
    expect(context.oAuthIdentityCreate).toHaveBeenCalledWith({
      data: {
        userId: 'user-baru',
        provider: 'google',
        providerUserId: googleIdentity.providerUserId,
      },
    });
    expect(context.googleMock.consumeState).toHaveBeenCalledWith(
      'state-1',
      'state-1',
    );
    expect(context.googleMock.exchangeCodeAndVerify).toHaveBeenCalledWith(
      'auth-code',
      { codeVerifier: 'verifier', nonce: 'nonce', mode: 'login' },
    );
    expect(context.mailMock.sendLoginEmail).not.toHaveBeenCalled();
    expect(context.mailMock.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('akun Google tertaut dengan profil kosong tetap langsung menuju /dashboard', async () => {
    const context = createGoogleService();
    prepareState(context);
    context.oAuthIdentityFindUnique.mockResolvedValue({
      user: {
        id: 'user-tertaut',
        fullName: 'Pengguna Lama',
        email: 'google@example.com',
        plan: 'free',
        emailVerifiedAt: new Date(),
        sessionVersion: 0,
        hasCompletedBusinessProfile: false,
        businessProfile: null,
      },
    });

    const result = await context.service.handleGoogleCallback({
      code: 'auth-code',
      state: 'state-1',
      cookieState: 'state-1',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.redirectUrl).toBe('http://localhost:3000/dashboard');
    expect(context.transaction).not.toHaveBeenCalled();
    expect(context.userUpdate).not.toHaveBeenCalled();
    expect(context.mailMock.sendLoginEmail).not.toHaveBeenCalled();
    expect(context.mailMock.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('menolak konflik email lama tanpa menggabungkan akun atau membuat duplikat', async () => {
    const context = createGoogleService();
    prepareState(context);
    context.oAuthIdentityFindUnique.mockResolvedValue(null);
    context.userFindUnique.mockResolvedValue({ id: 'user-email-lama' });

    const result = await context.service.handleGoogleCallback({
      code: 'auth-code',
      state: 'state-1',
      cookieState: 'state-1',
    });

    expect(result.accessToken).toBeUndefined();
    expect(result.redirectUrl).toBe(
      'http://localhost:3000/auth?mode=login&error=google_account_exists',
    );
    expect(context.transaction).not.toHaveBeenCalled();
    expect(context.userCreate).not.toHaveBeenCalled();
    expect(context.oAuthIdentityCreate).not.toHaveBeenCalled();
    expect(context.userUpdate).not.toHaveBeenCalled();
    expect(context.jwtMock.signAsync).not.toHaveBeenCalled();
  });

  it('pembatalan Google tidak menghasilkan sesi atau token', async () => {
    const context = createGoogleService();

    const result = await context.service.handleGoogleCallback({
      error: 'access_denied',
    });

    expect(result).toEqual({
      redirectUrl:
        'http://localhost:3000/auth?mode=login&error=oauth_cancelled',
    });
    expect(context.googleMock.consumeState).not.toHaveBeenCalled();
    expect(context.jwtMock.signAsync).not.toHaveBeenCalled();
  });

  it('state OAuth tidak valid tidak menghasilkan sesi', async () => {
    const context = createGoogleService();
    context.googleMock.consumeState.mockRejectedValue(
      new GoogleOAuthFlowError('oauth_state_invalid'),
    );

    const result = await context.service.handleGoogleCallback({
      code: 'auth-code',
      state: 'state-1',
      cookieState: 'state-salah',
    });

    expect(result).toEqual({
      redirectUrl:
        'http://localhost:3000/auth?mode=login&error=oauth_state_invalid',
    });
    expect(result.accessToken).toBeUndefined();
    expect(context.jwtMock.signAsync).not.toHaveBeenCalled();
  });

  it('email Google belum terverifikasi dikembalikan ke mode asal tanpa sesi', async () => {
    const context = createGoogleService();
    context.googleMock.consumeState.mockResolvedValue({
      codeVerifier: 'verifier',
      nonce: 'nonce',
      mode: 'register',
    });
    context.googleMock.exchangeCodeAndVerify.mockRejectedValue(
      new GoogleOAuthFlowError('google_email_not_verified'),
    );

    const result = await context.service.handleGoogleCallback({
      code: 'auth-code',
      state: 'state-1',
      cookieState: 'state-1',
    });

    expect(result).toEqual({
      redirectUrl:
        'http://localhost:3000/auth?mode=register&error=google_email_not_verified',
    });
    expect(result.accessToken).toBeUndefined();
  });
});
