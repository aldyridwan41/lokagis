import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResendVerificationDto } from './dto/resend-verification.dto.js';
import { UpdateBusinessProfileDto } from './dto/business-profile.dto.js';
import {
  findKecamatanById,
  findKecamatanByName,
} from '../common/kecamatan-options.js';
import {
  LocalAuthStore,
  type LocalBusinessProfileRecord,
} from './local-auth.store.js';
import { MailService } from './mail.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { AuthRateLimitService } from './auth-rate-limit.service.js';
import {
  GoogleOAuthFlowError,
  GoogleOAuthService,
  type GoogleIdentity,
} from './google-oauth.service.js';

const MAGIC_LINK_RESEND_COOLDOWN_MS = 60 * 1000;
const MAGIC_LINK_MAX_REQUESTS_PER_HOUR = 5;
const MAGIC_LINK_GENERIC_MESSAGE =
  'Jika email terdaftar, tautan telah dikirim ke email Anda.';

const LEGACY_PROFILE_PLACEHOLDERS = new Set([
  'belum ditentukan',
  'belum memiliki lokasi usaha',
  'usaha kuliner baru',
]);

function normalizeOptionalText(
  value: string | null | undefined,
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLegacyOptionalText(
  value: string | null | undefined,
): string | null {
  const normalized = normalizeOptionalText(value);
  if (!normalized) return null;
  return LEGACY_PROFILE_PLACEHOLDERS.has(normalized.toLowerCase())
    ? null
    : normalized;
}

type BusinessProfileSnapshot = {
  namaUsaha?: string | null;
  alamatUsaha?: string | null;
  kecamatanUsaha?: string | null;
  belumMemilikiLokasi?: boolean | null;
  memilikiUsahaKuliner?: boolean | null;
  kecamatanUsahaId?: string | null;
  kecamatanDiminatiId?: string | null;
  kecamatanDomisiliId?: string | null;
  alamatRumah?: string | null;
};

type PublicUserInput = {
  id: string;
  fullName: string;
  email: string;
  plan: string;
  emailVerifiedAt?: Date | string | null;
  hasCompletedBusinessProfile?: boolean;
  businessProfile?: BusinessProfileSnapshot | null;
  createdAt?: Date | string;
};

type SessionUserInput = PublicUserInput & {
  passwordHash?: string | null;
  sessionVersion?: number;
};

type MagicLinkUserInput = {
  id: string;
  fullName: string;
  email: string;
  emailVerifiedAt: Date | null;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly localStore = new LocalAuthStore();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly rateLimitService: AuthRateLimitService,
    private readonly googleOAuthService: GoogleOAuthService,
  ) {}

  async register(dto: RegisterDto, ip: string) {
    const fullName = dto.fullName.trim();
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertRegisterAllowed(ip);

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
        },
      });

      if (existingUser) {
        return this.handleExistingAccountRegistration(existingUser, ip);
      }

      let user: MagicLinkUserInput;

      try {
        user = await this.prisma.user.create({
          data: {
            fullName,
            email,
            passwordHash: null,
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            emailVerifiedAt: true,
          },
        });
      } catch (error: unknown) {
        if (this.getErrorCode(error) === 'P2002') {
          const racedUser = await this.prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              fullName: true,
              email: true,
              emailVerifiedAt: true,
            },
          });
          if (racedUser) {
            return this.handleExistingAccountRegistration(racedUser, ip);
          }
          throw new ServiceUnavailableException(
            'Pendaftaran tidak dapat diproses. Silakan coba lagi.',
          );
        }
        throw error;
      }

      try {
        await this.sendMagicLinkForUser(user);
      } catch (error: unknown) {
        await this.prisma.user
          .deleteMany({ where: { id: user.id, emailVerifiedAt: null } })
          .catch(() => undefined);

        if (error instanceof HttpException) throw error;

        throw new ServiceUnavailableException(
          'Gagal mengirim email verifikasi. Silakan coba lagi.',
        );
      }

      return {
        requiresEmailVerification: true as const,
        email,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;

      if (this.shouldUseLocalFallback(error)) {
        this.logger.warn(
          'Database auth tidak tersedia. Pendaftaran dengan verifikasi email membutuhkan database.',
        );
        throw new ServiceUnavailableException(
          'Layanan pendaftaran sedang tidak tersedia. Silakan coba lagi.',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertResendAllowed(email, ip);
    const genericResponse = {
      success: true as const,
      message: MAGIC_LINK_GENERIC_MESSAGE,
    };

    let user: MagicLinkUserInput | null;

    try {
      user = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
        },
      });
    } catch (error: unknown) {
      if (!this.shouldUseLocalFallback(error)) throw error;

      this.logger.warn(
        'Database auth tidak tersedia. Permintaan tautan masuk tidak diproses.',
      );
      this.rateLimitService.recordResendCooldown(email);
      return genericResponse;
    }

    if (!user) {
      this.rateLimitService.recordResendCooldown(email);
      return genericResponse;
    }

    try {
      await this.assertMagicLinkQuota(user.id);
      this.rateLimitService.recordResendCooldown(email);
      await this.sendMagicLinkForUser(user);
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        this.logger.error('Gagal memproses tautan masuk.');
        throw error;
      }

      if (this.shouldUseLocalFallback(error)) {
        this.logger.warn(
          'Database auth tidak tersedia. Permintaan tautan masuk tidak diproses.',
        );
        return genericResponse;
      }

      throw error;
    }

    return genericResponse;
  }

  async verifyMagicLink(rawToken: string, ip: string) {
    this.rateLimitService.assertMagicLinkVerifyAllowed(ip);

    try {
      const user = await this.emailVerificationService.consumeToken(rawToken);
      return this.createSessionResult(user);
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }

      if (this.shouldUseLocalFallback(error)) {
        throw new ServiceUnavailableException(
          'Layanan verifikasi sedang tidak tersedia. Silakan coba lagi.',
        );
      }
      throw error;
    }
  }

  async resendVerification(dto: ResendVerificationDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertResendAllowed(email, ip);
    const genericResponse = {
      success: true as const,
      message: MAGIC_LINK_GENERIC_MESSAGE,
    };

    let user: MagicLinkUserInput | null;

    try {
      user = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
        },
      });
    } catch (error: unknown) {
      if (this.shouldUseLocalFallback(error)) {
        throw new ServiceUnavailableException(
          'Layanan tautan sedang tidak tersedia. Silakan coba lagi.',
        );
      }
      throw error;
    }

    if (!user) {
      this.rateLimitService.recordResendCooldown(email);
      return genericResponse;
    }

    await this.assertMagicLinkQuota(user.id);

    try {
      this.rateLimitService.recordResendCooldown(email);
      await this.sendMagicLinkForUser(user);
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;

      throw new ServiceUnavailableException(
        'Gagal mengirim tautan. Silakan coba lagi.',
      );
    }

    return genericResponse;
  }

  async startGoogleAuth(mode: string | undefined) {
    try {
      return await this.googleOAuthService.createAuthorizationRequest(mode);
    } catch (error: unknown) {
      if (error instanceof GoogleOAuthFlowError) throw error;

      this.logger.error('Gagal memulai alur Google OAuth.');
      throw new GoogleOAuthFlowError('oauth_failed');
    }
  }

  getFrontendUrl(): string {
    return this.googleOAuthService.getFrontendUrl();
  }

  async handleGoogleCallback(input: {
    code?: string;
    state?: string;
    error?: string;
    cookieState?: string;
  }): Promise<{ accessToken?: string; redirectUrl: string }> {
    const frontendUrl = this.googleOAuthService.getFrontendUrl();
    const errorRedirect = (
      code: string,
      mode: string = 'login',
    ): { redirectUrl: string } => ({
      redirectUrl: `${frontendUrl}/auth?mode=${encodeURIComponent(
        mode,
      )}&error=${encodeURIComponent(code)}`,
    });

    if (input.error) {
      return errorRedirect('oauth_cancelled');
    }

    try {
      if (!input.code || !input.state) {
        throw new GoogleOAuthFlowError('oauth_state_invalid');
      }

      const stateRecord = await this.googleOAuthService.consumeState(
        input.state,
        input.cookieState,
      );

      try {
        const identity = await this.googleOAuthService.exchangeCodeAndVerify(
          input.code,
          stateRecord,
        );
        const resolved = await this.resolveGoogleUser(identity);
        const session = await this.createSessionResult(resolved.user);

        const redirectUrl = `${frontendUrl}/dashboard${
          resolved.isNewAccount ? '?newAccount=1' : ''
        }`;

        return {
          accessToken: session.accessToken,
          redirectUrl,
        };
      } catch (error: unknown) {
        if (error instanceof GoogleOAuthFlowError) {
          const errorMode =
            error.code === 'google_account_exists' ? 'login' : stateRecord.mode;
          return errorRedirect(error.code, errorMode);
        }
        throw error;
      }
    } catch (error: unknown) {
      if (error instanceof GoogleOAuthFlowError) {
        return errorRedirect(error.code);
      }

      this.logger.error('Callback Google OAuth gagal diproses.');
      return errorRedirect('oauth_failed');
    }
  }

  async getMe(userId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          plan: true,
          hasCompletedBusinessProfile: true,
          createdAt: true,
          businessProfile: {
            select: {
              namaUsaha: true,
              alamatUsaha: true,
              kecamatanUsaha: true,
              belumMemilikiLokasi: true,
              memilikiUsahaKuliner: true,
              kecamatanUsahaId: true,
              kecamatanDiminatiId: true,
              kecamatanDomisiliId: true,
              alamatRumah: true,
            },
          },
        },
      });

      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        authenticated: true as const,
        user: this.toPublicUser(user),
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) throw error;
      if (!this.shouldUseLocalFallback(error)) throw error;

      const user = await this.localStore.findById(userId);
      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        authenticated: true as const,
        user: this.toPublicUser(user),
      };
    }
  }

  async getBusinessProfile(userId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          hasCompletedBusinessProfile: true,
          businessProfile: {
            select: {
              namaUsaha: true,
              alamatUsaha: true,
              kecamatanUsaha: true,
              belumMemilikiLokasi: true,
              memilikiUsahaKuliner: true,
              kecamatanUsahaId: true,
              kecamatanDiminatiId: true,
              kecamatanDomisiliId: true,
              alamatRumah: true,
            },
          },
        },
      });

      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        hasCompletedBusinessProfile: Boolean(user.hasCompletedBusinessProfile),
        profile: this.toPublicBusinessProfile(user.businessProfile),
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) throw error;
      if (!this.shouldUseLocalFallback(error)) throw error;

      const user = await this.localStore.findById(userId);
      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        hasCompletedBusinessProfile: Boolean(user.hasCompletedBusinessProfile),
        profile: this.toPublicBusinessProfile(user.businessProfile),
      };
    }
  }

  async updateBusinessProfile(userId: string, dto: UpdateBusinessProfileDto) {
    const profile = this.normalizeBusinessProfile(dto);

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!existingUser) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.businessProfile.upsert({
          where: { userId },
          create: {
            userId,
            ...profile,
          },
          update: profile,
        });

        await tx.user.update({
          where: { id: userId },
          data: { hasCompletedBusinessProfile: true },
        });
      });

      return {
        hasCompletedBusinessProfile: true,
        profile,
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }

      if (!this.shouldUseLocalFallback(error)) throw error;

      const user = await this.localStore.saveBusinessProfile(userId, profile);
      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        hasCompletedBusinessProfile: true,
        profile,
      };
    }
  }

  private async handleExistingAccountRegistration(
    user: MagicLinkUserInput,
    ip: string,
  ) {
    this.rateLimitService.assertResendAllowed(user.email, ip);
    await this.assertMagicLinkQuota(user.id);
    this.rateLimitService.recordResendCooldown(user.email);
    await this.sendMagicLinkForUser(user);

    return {
      requiresEmailVerification: true as const,
      email: user.email,
    };
  }

  private async assertMagicLinkQuota(userId: string): Promise<void> {
    const latestToken =
      await this.emailVerificationService.getLatestToken(userId);

    if (
      latestToken &&
      Date.now() - latestToken.createdAt.getTime() <
        MAGIC_LINK_RESEND_COOLDOWN_MS
    ) {
      throw new HttpException(
        'Tunggu 60 detik sebelum meminta tautan baru.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const requestsLastHour =
      await this.emailVerificationService.countRequestsSince(
        userId,
        new Date(Date.now() - 60 * 60 * 1000),
      );

    if (requestsLastHour >= MAGIC_LINK_MAX_REQUESTS_PER_HOUR) {
      throw new HttpException(
        'Terlalu banyak permintaan tautan. Silakan coba lagi nanti.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async sendMagicLinkForUser(user: MagicLinkUserInput): Promise<void> {
    let issuedToken: { id: string; token: string } | null = null;

    try {
      issuedToken = await this.emailVerificationService.issueToken(
        user.id,
        user.email,
      );
      const linkUrl = `${this.getFrontendUrl()}/auth/verify-email#token=${encodeURIComponent(issuedToken.token)}`;

      if (user.emailVerifiedAt) {
        await this.mailService.sendLoginEmail(
          user.email,
          user.fullName,
          linkUrl,
        );
      } else {
        await this.mailService.sendVerificationEmail(
          user.email,
          user.fullName,
          linkUrl,
        );
      }
    } catch (error: unknown) {
      if (issuedToken) {
        await this.emailVerificationService
          .discardToken(issuedToken.id)
          .catch(() => undefined);
      }
      throw error;
    }
  }

  private async resolveGoogleUser(identity: GoogleIdentity): Promise<{
    user: SessionUserInput;
    isNewAccount: boolean;
  }> {
    const existingIdentity = await this.prisma.oAuthIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider: identity.provider,
          providerUserId: identity.providerUserId,
        },
      },
      include: {
        user: { include: { businessProfile: true } },
      },
    });

    if (existingIdentity) {
      let user = existingIdentity.user;

      if (!user.emailVerifiedAt) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { emailVerifiedAt: new Date() },
          include: { businessProfile: true },
        });
      }

      return { user, isNewAccount: false };
    }

    const existingEmailUser = await this.prisma.user.findUnique({
      where: { email: identity.email },
      select: { id: true },
    });

    if (existingEmailUser) {
      throw new GoogleOAuthFlowError('google_account_exists');
    }

    try {
      const createdUser = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            fullName: identity.fullName,
            email: identity.email,
            passwordHash: null,
            emailVerifiedAt: new Date(),
          },
          include: { businessProfile: true },
        });

        await tx.oAuthIdentity.create({
          data: {
            userId: user.id,
            provider: identity.provider,
            providerUserId: identity.providerUserId,
          },
        });

        return user;
      });

      return { user: createdUser, isNewAccount: true };
    } catch (error: unknown) {
      if (this.getErrorCode(error) === 'P2002') {
        throw new GoogleOAuthFlowError('google_account_exists');
      }
      throw error;
    }
  }

  private normalizeBusinessProfile(
    dto: UpdateBusinessProfileDto,
  ): LocalBusinessProfileRecord {
    const hasNewPayload =
      dto.memilikiUsahaKuliner !== undefined ||
      dto.kecamatanUsahaId !== undefined ||
      dto.kecamatanDiminatiId !== undefined ||
      dto.kecamatanDomisiliId !== undefined ||
      dto.alamatRumah !== undefined;

    if (!hasNewPayload && dto.belumMemilikiLokasi !== undefined) {
      return this.normalizeLegacyBusinessProfile(dto);
    }

    const memilikiUsahaKuliner = dto.memilikiUsahaKuliner ?? null;
    const kecamatanDiminatiId = this.normalizeKecamatanId(
      dto.kecamatanDiminatiId,
      'Kecamatan diminati',
    );
    const alamatRumah = normalizeOptionalText(dto.alamatRumah);
    const kecamatanDomisiliId = this.normalizeKecamatanId(
      dto.kecamatanDomisiliId,
      'Kecamatan domisili',
    );

    if (alamatRumah && !kecamatanDomisiliId) {
      throw new BadRequestException(
        'Kecamatan domisili wajib dipilih jika alamat rumah diisi',
      );
    }

    let kecamatanUsahaId = this.normalizeKecamatanId(
      dto.kecamatanUsahaId,
      'Kecamatan lokasi usaha',
    );
    let namaUsaha = normalizeOptionalText(dto.namaUsaha);
    let alamatUsaha = normalizeOptionalText(dto.alamatUsaha);

    if (memilikiUsahaKuliner === false) {
      kecamatanUsahaId = null;
      namaUsaha = null;
      alamatUsaha = null;
    }

    const lokasiUsaha = findKecamatanById(kecamatanUsahaId);

    return {
      namaUsaha,
      alamatUsaha,
      kecamatanUsaha: lokasiUsaha?.nama ?? null,
      belumMemilikiLokasi: kecamatanUsahaId === null,
      memilikiUsahaKuliner,
      kecamatanUsahaId,
      kecamatanDiminatiId,
      kecamatanDomisiliId,
      alamatRumah,
    };
  }

  private normalizeLegacyBusinessProfile(
    dto: UpdateBusinessProfileDto,
  ): LocalBusinessProfileRecord {
    const namaUsaha = normalizeLegacyOptionalText(dto.namaUsaha);
    const alamatUsaha = normalizeLegacyOptionalText(dto.alamatUsaha);
    const kecamatanUsaha = normalizeLegacyOptionalText(dto.kecamatanUsaha);

    if (!dto.belumMemilikiLokasi) {
      if (!namaUsaha) {
        throw new BadRequestException('Nama usaha wajib diisi');
      }
      if (!alamatUsaha) {
        throw new BadRequestException('Alamat usaha wajib diisi');
      }
      if (!kecamatanUsaha) {
        throw new BadRequestException('Kecamatan usaha wajib diisi');
      }

      const matchedKecamatan = findKecamatanByName(kecamatanUsaha);
      if (!matchedKecamatan) {
        throw new BadRequestException('Kecamatan usaha tidak valid');
      }

      return {
        namaUsaha,
        alamatUsaha,
        kecamatanUsaha: matchedKecamatan.nama,
        belumMemilikiLokasi: false,
        memilikiUsahaKuliner: null,
        kecamatanUsahaId: null,
        kecamatanDiminatiId: null,
        kecamatanDomisiliId: null,
        alamatRumah: null,
      };
    }

    return {
      namaUsaha,
      alamatUsaha,
      kecamatanUsaha,
      belumMemilikiLokasi: true,
      memilikiUsahaKuliner: null,
      kecamatanUsahaId: null,
      kecamatanDiminatiId: null,
      kecamatanDomisiliId: null,
      alamatRumah: null,
    };
  }

  private normalizeKecamatanId(
    value: string | null | undefined,
    label: string,
  ): string | null {
    const id = normalizeOptionalText(value);
    if (!id) return null;

    const matched = findKecamatanById(id);
    if (!matched) {
      throw new BadRequestException(`${label} tidak valid`);
    }

    return matched.id;
  }

  private toPublicBusinessProfile(
    profile: BusinessProfileSnapshot | null | undefined,
  ) {
    if (!profile) return null;

    return {
      namaUsaha: profile.namaUsaha ?? null,
      alamatUsaha: profile.alamatUsaha ?? null,
      kecamatanUsaha: profile.kecamatanUsaha ?? null,
      belumMemilikiLokasi: Boolean(profile.belumMemilikiLokasi),
      memilikiUsahaKuliner: profile.memilikiUsahaKuliner ?? null,
      kecamatanUsahaId: profile.kecamatanUsahaId ?? null,
      kecamatanDiminatiId: profile.kecamatanDiminatiId ?? null,
      kecamatanDomisiliId: profile.kecamatanDomisiliId ?? null,
      alamatRumah: profile.alamatRumah ?? null,
    };
  }

  private toPublicUser(user: PublicUserInput) {
    const profile = this.toPublicBusinessProfile(user.businessProfile);

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      plan: user.plan,
      hasCompletedBusinessProfile: Boolean(user.hasCompletedBusinessProfile),
      businessProfile: profile,
      ...(user.createdAt ? { createdAt: user.createdAt } : {}),
    };
  }

  private async createSessionResult(user: SessionUserInput) {
    if (user.emailVerifiedAt === null) {
      throw new UnauthorizedException('Email belum diverifikasi');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      ver: user.sessionVersion ?? 0,
    });

    return {
      accessToken,
      user: this.toPublicUser(user),
    };
  }

  private shouldUseLocalFallback(error: unknown): boolean {
    if (
      process.env.NODE_ENV === 'production' ||
      process.env.AUTH_LOCAL_FALLBACK !== 'true'
    ) {
      return false;
    }

    const message = error instanceof Error ? error.message : String(error);
    const code = this.getErrorCode(error);
    if (code && /^P10\d{2}$/.test(code)) return true;

    return /(tenant\/user|ENOTFOUND|ECONNREFUSED|EACCES|database|connect|timeout|closed|terminated)/i.test(
      message,
    );
  }

  private getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'code' in error) {
      return String((error as { code?: unknown }).code);
    }
    return undefined;
  }
}
