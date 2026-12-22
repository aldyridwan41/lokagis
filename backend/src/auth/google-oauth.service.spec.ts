/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { createHash } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import {
  GoogleOAuthFlowError,
  GoogleOAuthService,
} from './google-oauth.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

type OAuthClientMock = {
  generateAuthUrl: jest.Mock;
  getToken: jest.Mock;
  verifyIdToken: jest.Mock;
};

function createService(
  overrides: Record<string, string | undefined> = {},
  attachClient = true,
) {
  const oAuthStateDeleteMany = jest.fn().mockResolvedValue({ count: 0 });
  const oAuthStateCreate = jest.fn().mockResolvedValue({});
  const oAuthStateFindUnique = jest.fn();

  const configValues: Record<string, string | undefined> = {
    GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_CALLBACK_URL: 'http://localhost:4000/auth/google/callback',
    FRONTEND_URL: 'http://localhost:3000/',
    ...overrides,
  };

  const prismaMock = {
    oAuthState: {
      deleteMany: oAuthStateDeleteMany,
      create: oAuthStateCreate,
      findUnique: oAuthStateFindUnique,
    },
  };
  const configMock = {
    get: (key: string) => configValues[key],
  } as unknown as ConfigService;

  const service = new GoogleOAuthService(
    prismaMock as unknown as PrismaService,
    configMock,
  );

  const clientMock: OAuthClientMock = {
    generateAuthUrl: jest.fn(),
    getToken: jest.fn(),
    verifyIdToken: jest.fn(),
  };

  if (attachClient) {
    (
      service as unknown as { oauthClient: OAuthClientMock | null }
    ).oauthClient = clientMock;
  }

  return {
    service,
    clientMock,
    oAuthStateDeleteMany,
    oAuthStateCreate,
    oAuthStateFindUnique,
  };
}

async function expectOAuthError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(GoogleOAuthFlowError);
  expect((error as GoogleOAuthFlowError).code).toBe(code);
}

function createIdTokenPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    iss: 'https://accounts.google.com',
    aud: 'test-client-id.apps.googleusercontent.com',
    exp: Math.floor(Date.now() / 1000) + 3600,
    nonce: 'nonce-1',
    email_verified: true,
    sub: 'google-sub-1',
    email: 'Pengguna@Example.com',
    name: 'Pengguna Google',
    ...overrides,
  };
}

function prepareTokenVerification(
  context: ReturnType<typeof createService>,
  payload?: Record<string, unknown>,
) {
  context.clientMock.getToken.mockResolvedValue({
    tokens: { id_token: 'id-token-1' },
  });
  context.clientMock.verifyIdToken.mockResolvedValue({
    getPayload: () =>
      payload === undefined ? createIdTokenPayload() : payload,
  });
}

describe('GoogleOAuthService', () => {
  it('membuat authorization request dengan PKCE, state, nonce, dan mode aman', async () => {
    const context = createService();
    let capturedAuthOptions: Record<string, unknown> | undefined;
    let capturedStateRecord: Record<string, unknown> | undefined;

    context.clientMock.generateAuthUrl.mockImplementation((options) => {
      capturedAuthOptions = options;
      return 'https://accounts.google.com/o/oauth2/v2/auth?mock=1';
    });
    context.oAuthStateCreate.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => {
        capturedStateRecord = data;
        return Promise.resolve({});
      },
    );

    const result = await context.service.createAuthorizationRequest('register');

    expect(result.authUrl).toBe(
      'https://accounts.google.com/o/oauth2/v2/auth?mock=1',
    );
    expect(result.state).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(context.oAuthStateDeleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: expect.any(Date) } },
    });
    expect(capturedStateRecord).toMatchObject({
      state: result.state,
      provider: 'google',
      mode: 'register',
      expiresAt: expect.any(Date),
    });
    expect(typeof capturedStateRecord?.codeVerifier).toBe('string');
    expect(typeof capturedStateRecord?.nonce).toBe('string');
    expect(capturedAuthOptions).toMatchObject({
      access_type: 'online',
      scope: ['openid', 'email', 'profile'],
      state: result.state,
      nonce: capturedStateRecord?.nonce,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    expect(capturedAuthOptions?.code_challenge).toBe(
      createHash('sha256')
        .update(String(capturedStateRecord?.codeVerifier))
        .digest('base64url'),
    );
    expect(
      (capturedStateRecord?.expiresAt as Date).getTime() - Date.now(),
    ).toBeGreaterThan(9 * 60 * 1000);
  });

  it('menolak memulai OAuth bila konfigurasi Google belum lengkap', async () => {
    const context = createService({ GOOGLE_CLIENT_SECRET: undefined }, false);
    await expectOAuthError(
      context.service.createAuthorizationRequest('login'),
      'oauth_not_configured',
    );
  });

  it('menolak state yang tidak cocok dengan cookie', async () => {
    const context = createService();
    await expectOAuthError(
      context.service.consumeState('state-1', 'state-lain'),
      'oauth_state_invalid',
    );
    expect(context.oAuthStateFindUnique).not.toHaveBeenCalled();
  });

  it('mengonsumsi state valid satu kali', async () => {
    const context = createService();
    const record = {
      id: 'oauth-state-id',
      state: 'state-1',
      provider: 'google',
      codeVerifier: 'verifier',
      nonce: 'nonce',
      mode: 'login',
      expiresAt: new Date(Date.now() + 60_000),
    };
    context.oAuthStateFindUnique.mockResolvedValue(record);
    context.oAuthStateDeleteMany.mockResolvedValue({ count: 1 });

    await expect(
      context.service.consumeState('state-1', 'state-1'),
    ).resolves.toBe(record);
    expect(context.oAuthStateDeleteMany).toHaveBeenCalledWith({
      where: { id: 'oauth-state-id', state: 'state-1' },
    });
  });

  it('menolak state kedaluwarsa dan menghapusnya', async () => {
    const context = createService();
    context.oAuthStateFindUnique.mockResolvedValue({
      id: 'oauth-state-id',
      state: 'state-1',
      provider: 'google',
      expiresAt: new Date(Date.now() - 1_000),
    });

    await expectOAuthError(
      context.service.consumeState('state-1', 'state-1'),
      'oauth_state_invalid',
    );
    expect(context.oAuthStateDeleteMany).toHaveBeenCalledWith({
      where: { id: 'oauth-state-id' },
    });
  });

  it('menolak state yang sudah dipakai oleh permintaan lain', async () => {
    const context = createService();
    context.oAuthStateFindUnique.mockResolvedValue({
      id: 'oauth-state-id',
      state: 'state-1',
      provider: 'google',
      expiresAt: new Date(Date.now() + 60_000),
    });
    context.oAuthStateDeleteMany.mockResolvedValue({ count: 0 });

    await expectOAuthError(
      context.service.consumeState('state-1', 'state-1'),
      'oauth_state_invalid',
    );
  });

  it('menukar code dengan PKCE dan memverifikasi ID token Google yang valid', async () => {
    const context = createService();
    prepareTokenVerification(context);

    const identity = await context.service.exchangeCodeAndVerify('auth-code', {
      codeVerifier: 'verifier-1',
      nonce: 'nonce-1',
    });

    expect(context.clientMock.getToken).toHaveBeenCalledWith({
      code: 'auth-code',
      codeVerifier: 'verifier-1',
    });
    expect(context.clientMock.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'id-token-1',
      audience: 'test-client-id.apps.googleusercontent.com',
    });
    expect(identity).toEqual({
      provider: 'google',
      providerUserId: 'google-sub-1',
      email: 'pengguna@example.com',
      fullName: 'Pengguna Google',
    });
  });

  it.each([
    ['issuer tidak valid', { iss: 'https://evil.example' }, 'oauth_failed'],
    ['audience tidak valid', { aud: 'client-lain' }, 'oauth_failed'],
    [
      'token kedaluwarsa',
      { exp: Math.floor(Date.now() / 1000) - 10 },
      'oauth_failed',
    ],
    ['nonce tidak cocok', { nonce: 'nonce-lain' }, 'oauth_failed'],
    ['tanpa sub', { sub: undefined }, 'oauth_failed'],
    [
      'email belum terverifikasi',
      { email_verified: false },
      'google_email_not_verified',
    ],
    [
      'email_verified bukan boolean true',
      { email_verified: 'true' },
      'google_email_not_verified',
    ],
  ])('menolak ID token: %s', async (_label, overrides, expectedCode) => {
    const context = createService();
    prepareTokenVerification(context, createIdTokenPayload(overrides));

    await expectOAuthError(
      context.service.exchangeCodeAndVerify('auth-code', {
        codeVerifier: 'verifier-1',
        nonce: 'nonce-1',
      }),
      expectedCode,
    );
  });

  it('menolak kegagalan penukaran code dan ID token yang tidak ada', async () => {
    const first = createService();
    first.clientMock.getToken.mockRejectedValue(new Error('network'));
    await expectOAuthError(
      first.service.exchangeCodeAndVerify('auth-code', {
        codeVerifier: 'verifier',
        nonce: 'nonce-1',
      }),
      'oauth_failed',
    );

    const second = createService();
    second.clientMock.getToken.mockResolvedValue({ tokens: {} });
    await expectOAuthError(
      second.service.exchangeCodeAndVerify('auth-code', {
        codeVerifier: 'verifier',
        nonce: 'nonce-1',
      }),
      'oauth_failed',
    );
  });
});
