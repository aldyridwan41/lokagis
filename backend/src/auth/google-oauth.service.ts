import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CodeChallengeMethod,
  OAuth2Client,
  type TokenPayload,
} from 'google-auth-library';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

export type GoogleOAuthErrorCode =
  | 'oauth_not_configured'
  | 'oauth_state_invalid'
  | 'oauth_failed'
  | 'google_email_not_verified'
  | 'google_account_exists'
  | 'oauth_cancelled';

export class GoogleOAuthFlowError extends Error {
  constructor(public readonly code: GoogleOAuthErrorCode) {
    super(code);
    this.name = 'GoogleOAuthFlowError';
  }
}

export type GoogleIdentity = {
  provider: 'google';
  providerUserId: string;
  email: string;
  fullName: string;
};

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class GoogleOAuthService {
  private readonly clientId: string | undefined;
  private readonly clientSecret: string | undefined;
  private readonly callbackUrl: string | undefined;
  private readonly frontendUrl: string;
  private readonly oauthClient: OAuth2Client | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    this.clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    this.callbackUrl = this.configService.get<string>('GOOGLE_CALLBACK_URL');
    this.frontendUrl = (
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000'
    ).replace(/\/+$/, '');

    this.oauthClient =
      this.clientId && this.clientSecret && this.callbackUrl
        ? new OAuth2Client(this.clientId, this.clientSecret, this.callbackUrl)
        : null;
  }

  getFrontendUrl(): string {
    return this.frontendUrl;
  }

  async createAuthorizationRequest(mode: string | undefined) {
    if (!this.oauthClient || !this.clientId) {
      throw new GoogleOAuthFlowError('oauth_not_configured');
    }

    const normalizedMode = mode === 'register' ? 'register' : 'login';
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    const expiresAt = new Date(Date.now() + OAUTH_STATE_TTL_MS);

    await this.prisma.oAuthState.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    await this.prisma.oAuthState.create({
      data: {
        state,
        provider: 'google',
        codeVerifier,
        nonce,
        mode: normalizedMode,
        expiresAt,
      },
    });

    const authUrl = this.oauthClient.generateAuthUrl({
      access_type: 'online',
      scope: ['openid', 'email', 'profile'],
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
      prompt: 'select_account',
    });

    return { authUrl, state };
  }

  async consumeState(state: string, cookieState: string | undefined) {
    if (!state || !cookieState || !this.safeEqual(state, cookieState)) {
      throw new GoogleOAuthFlowError('oauth_state_invalid');
    }

    const record = await this.prisma.oAuthState.findUnique({
      where: { state },
    });

    if (
      !record ||
      record.provider !== 'google' ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      if (record) {
        await this.prisma.oAuthState.deleteMany({ where: { id: record.id } });
      }
      throw new GoogleOAuthFlowError('oauth_state_invalid');
    }

    const deleted = await this.prisma.oAuthState.deleteMany({
      where: { id: record.id, state },
    });

    if (deleted.count !== 1) {
      throw new GoogleOAuthFlowError('oauth_state_invalid');
    }

    return record;
  }

  async exchangeCodeAndVerify(
    code: string | undefined,
    stateRecord: { codeVerifier: string; nonce: string },
  ): Promise<GoogleIdentity> {
    if (!this.oauthClient || !this.clientId || !code) {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    let idToken: string | undefined;

    try {
      const tokenResponse = await this.oauthClient.getToken({
        code,
        codeVerifier: stateRecord.codeVerifier,
      });
      idToken = tokenResponse.tokens.id_token ?? undefined;
    } catch {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    if (!idToken) {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    let payload: TokenPayload | undefined;

    try {
      const ticket = await this.oauthClient.verifyIdToken({
        idToken,
        audience: this.clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    if (!payload) {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    const validIssuer =
      payload.iss === 'accounts.google.com' ||
      payload.iss === 'https://accounts.google.com';
    const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    const validAudience =
      payload.aud !== undefined && audience.includes(this.clientId);
    const validExpiry =
      typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    const payloadNonce = (payload as TokenPayload & { nonce?: string }).nonce;
    const validNonce =
      typeof payloadNonce === 'string' && payloadNonce === stateRecord.nonce;

    if (!validIssuer || !validAudience || !validExpiry || !validNonce) {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    if (payload.email_verified !== true) {
      throw new GoogleOAuthFlowError('google_email_not_verified');
    }

    if (!payload.sub || !payload.email) {
      throw new GoogleOAuthFlowError('oauth_failed');
    }

    const email = payload.email.trim().toLowerCase();
    const fullName = payload.name?.trim() || email.split('@')[0];

    return {
      provider: 'google',
      providerUserId: payload.sub,
      email,
      fullName,
    };
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);

    if (leftBuffer.length !== rightBuffer.length) {
      return false;
    }

    return timingSafeEqual(leftBuffer, rightBuffer);
  }
}
