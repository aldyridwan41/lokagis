import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller.js';
import { GoogleOAuthFlowError } from './google-oauth.service.js';
import type { AuthService } from './auth.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

function createController(secureSetting: string | undefined = 'true') {
  const verifyMagicLink = jest.fn();
  const startGoogleAuth = jest.fn();
  const handleGoogleCallback = jest.fn();
  const getFrontendUrl = jest.fn().mockReturnValue('http://localhost:3000');
  const authServiceMock = {
    verifyMagicLink,
    startGoogleAuth,
    handleGoogleCallback,
    getFrontendUrl,
  };
  const configMock = {
    get: (key: string) => (key === 'COOKIE_SECURE' ? secureSetting : undefined),
  } as unknown as ConfigService;
  const controller = new AuthController(
    authServiceMock as unknown as AuthService,
    configMock,
  );
  return {
    controller,
    verifyMagicLink,
    startGoogleAuth,
    handleGoogleCallback,
    getFrontendUrl,
  };
}

function createResponse() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
    redirect: jest.fn(),
  };
}

function createRequest(cookieState?: string) {
  return {
    ip: '127.0.0.1',
    socket: { remoteAddress: '127.0.0.1' },
    cookies: cookieState ? { oauth_state: cookieState } : {},
  };
}

describe('AuthController cookie dan redirect', () => {
  it('verify-magic-link menyetel cookie sesi HttpOnly aman dan tidak membocorkan token di body', async () => {
    const { controller, verifyMagicLink } = createController('true');
    const user = {
      id: 'user-1',
      fullName: 'Pengguna',
      email: 'user@example.com',
      plan: 'free',
      hasCompletedBusinessProfile: false,
      businessProfile: null,
    };
    verifyMagicLink.mockResolvedValue({
      accessToken: 'signed-session-token',
      user,
    });
    const response = createResponse();

    const result = await controller.verifyMagicLink(
      { token: 'raw-magic-token' },
      createRequest() as unknown as Request,
      response as unknown as Response,
    );

    expect(verifyMagicLink).toHaveBeenCalledWith(
      'raw-magic-token',
      '127.0.0.1',
    );
    expect(response.cookie).toHaveBeenCalledWith(
      'access_token',
      'signed-session-token',
      { httpOnly: true, sameSite: 'lax', secure: true, path: '/' },
    );
    expect(result).toEqual({ user });
    expect(JSON.stringify(result)).not.toContain('signed-session-token');
    expect(JSON.stringify(result)).not.toContain('raw-magic-token');
  });

  it('cookie tidak secure saat COOKIE_SECURE=false', async () => {
    const { controller, verifyMagicLink } = createController('false');
    verifyMagicLink.mockResolvedValue({
      accessToken: 'signed-session-token',
      user: { id: 'user-1' },
    });
    const response = createResponse();

    await controller.verifyMagicLink(
      { token: 'raw-magic-token' },
      createRequest() as unknown as Request,
      response as unknown as Response,
    );

    expect(response.cookie).toHaveBeenCalledWith(
      'access_token',
      'signed-session-token',
      { httpOnly: true, sameSite: 'lax', secure: false, path: '/' },
    );
  });

  it('Google callback sukses menyetel cookie sesi, menghapus state, dan redirect ke /dashboard', async () => {
    const { controller, handleGoogleCallback } = createController('true');
    handleGoogleCallback.mockResolvedValue({
      accessToken: 'signed-google-token',
      redirectUrl: 'http://localhost:3000/dashboard',
    });
    const response = createResponse();

    await controller.googleCallback(
      'auth-code',
      'state-1',
      undefined,
      createRequest('state-1') as unknown as Request,
      response as unknown as Response,
    );

    expect(handleGoogleCallback).toHaveBeenCalledWith({
      code: 'auth-code',
      state: 'state-1',
      error: undefined,
      cookieState: 'state-1',
    });
    expect(response.clearCookie).toHaveBeenCalledWith('oauth_state', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
    });
    expect(response.cookie).toHaveBeenCalledWith(
      'access_token',
      'signed-google-token',
      { httpOnly: true, sameSite: 'lax', secure: true, path: '/' },
    );
    expect(response.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/dashboard',
    );
  });

  it('Google callback gagal atau dibatalkan tidak menyetel cookie sesi', async () => {
    const { controller, handleGoogleCallback } = createController('true');
    handleGoogleCallback.mockResolvedValue({
      redirectUrl:
        'http://localhost:3000/auth?mode=login&error=oauth_cancelled',
    });
    const response = createResponse();

    await controller.googleCallback(
      undefined,
      undefined,
      'access_denied',
      createRequest('state-1') as unknown as Request,
      response as unknown as Response,
    );

    expect(response.clearCookie).toHaveBeenCalledWith('oauth_state', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
    });
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/auth?mode=login&error=oauth_cancelled',
    );
  });

  it('Google auth gagal konfigurasi mengarahkan ke halaman auth dengan kode error', async () => {
    const { controller, startGoogleAuth, getFrontendUrl } =
      createController('true');
    startGoogleAuth.mockRejectedValue(
      new GoogleOAuthFlowError('oauth_not_configured'),
    );
    const response = createResponse();

    await controller.googleAuth('register', response as unknown as Response);

    expect(getFrontendUrl).toHaveBeenCalled();
    expect(response.clearCookie).toHaveBeenCalledWith('oauth_state', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
    });
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/auth?mode=register&error=oauth_not_configured',
    );
  });

  it('logout menghapus cookie access_token dengan opsi yang sama', () => {
    const { controller } = createController('true');
    const response = createResponse();

    const result = controller.logout(response as unknown as Response);

    expect(response.clearCookie).toHaveBeenCalledWith('access_token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
    });
    expect(result).toEqual({ success: true, message: 'Logout berhasil' });
  });
});
