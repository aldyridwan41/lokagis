import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as argon2 from 'argon2';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResendOtpDto } from './dto/resend-otp.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { UpdateBusinessProfileDto } from './dto/business-profile.dto.js';
import {
  LocalAuthStore,
  type LocalBusinessProfileRecord,
} from './local-auth.store.js';
import { MailService } from './mail.service.js';
import { EmailOtpService } from './email-otp.service.js';
import { AuthRateLimitService } from './auth-rate-limit.service.js';
import {
  GoogleOAuthFlowError,
  GoogleOAuthService,
  type GoogleIdentity,
} from './google-oauth.service.js';

const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_REQUESTS_PER_HOUR = 5;
const OTP_GENERIC_RESEND_MESSAGE =
  'Jika email terdaftar dan belum terverifikasi, kode verifikasi telah dikirim.';

type PublicUserInput = {
  id: string;
  fullName: string;
  email: string;
  plan: string;
  emailVerifiedAt?: Date | string | null;
  hasCompletedBusinessProfile?: boolean;
  businessProfile?: {
    namaUsaha: string;
    alamatUsaha: string;
    kecamatanUsaha: string;
    belumMemilikiLokasi: boolean;
  } | null;
  createdAt?: Date | string;
};

type SessionUserInput = PublicUserInput & {
  passwordHash?: string | null;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly localStore = new LocalAuthStore();
  private readonly passwordResetTokens = new Map<
    string,
    { email: string; provider: 'database' | 'local'; expiresAt: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly emailOtpService: EmailOtpService,
    private readonly rateLimitService: AuthRateLimitService,
    private readonly googleOAuthService: GoogleOAuthService,
  ) {}

  async register(dto: RegisterDto, ip: string) {
    const fullName = dto.fullName.trim();
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertRegisterAllowed(ip);
    const passwordHash = await argon2.hash(dto.password);

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existingUser) {
        throw new ConflictException('Email sudah terdaftar');
      }

      const user = await this.prisma.user.create({
        data: {
          fullName,
          email,
          passwordHash,
        },
      });

      let issuedOtp: { id: string; otp: string } | null = null;

      try {
        issuedOtp = await this.emailOtpService.issueOtp(user.id, email);
        await this.mailService.sendOtpEmail(email, issuedOtp.otp);
      } catch (error: unknown) {
        if (issuedOtp) {
          await this.emailOtpService
            .discardOtp(issuedOtp.id)
            .catch(() => undefined);
        }
        await this.prisma.user
          .deleteMany({ where: { id: user.id, emailVerifiedAt: null } })
          .catch(() => undefined);

        if (error instanceof HttpException) throw error;

        throw new ServiceUnavailableException(
          'Gagal mengirim kode verifikasi. Silakan coba lagi.',
        );
      }

      return {
        requiresEmailVerification: true as const,
        email,
      };
    } catch (error: unknown) {
      if (this.getErrorCode(error) === 'P2002') {
        throw new ConflictException('Email sudah terdaftar');
      }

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

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    let user: SessionUserInput | null;

    try {
      user = await this.prisma.user.findUnique({
        where: { email },
        include: { businessProfile: true },
      });
    } catch (error: unknown) {
      if (!this.shouldUseLocalFallback(error)) throw error;

      this.logger.warn(
        'Database auth tidak tersedia. Memeriksa penyimpanan akun lokal development.',
      );
      user = await this.localStore.findByEmail(email);
    }

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Email atau kata sandi salah');
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau kata sandi salah');
    }

    if (user.emailVerifiedAt === null) {
      return {
        requiresEmailVerification: true as const,
        email,
      };
    }

    return this.createSessionResult(user);
  }

  async verifyEmail(dto: VerifyEmailDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertVerifyAllowed(email, ip);

    let user: { id: string; emailVerifiedAt: Date | null } | null;

    try {
      user = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true, emailVerifiedAt: true },
      });
    } catch (error: unknown) {
      if (this.shouldUseLocalFallback(error)) {
        throw new ServiceUnavailableException(
          'Layanan verifikasi sedang tidak tersedia. Silakan coba lagi.',
        );
      }
      throw error;
    }

    if (!user) {
      throw new BadRequestException(
        'Kode verifikasi tidak valid atau sudah kedaluwarsa.',
      );
    }

    if (user.emailVerifiedAt) {
      throw new BadRequestException(
        'Kode verifikasi tidak valid atau sudah kedaluwarsa.',
      );
    }

    const verifiedUser = await this.emailOtpService.verifyOtp(user.id, dto.otp);

    return this.createSessionResult(verifiedUser);
  }

  async resendOtp(dto: ResendOtpDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    this.rateLimitService.assertResendAllowed(email, ip);

    let user: { id: string; emailVerifiedAt: Date | null } | null;

    try {
      user = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true, emailVerifiedAt: true },
      });
    } catch (error: unknown) {
      if (this.shouldUseLocalFallback(error)) {
        throw new ServiceUnavailableException(
          'Layanan verifikasi sedang tidak tersedia. Silakan coba lagi.',
        );
      }
      throw error;
    }

    const genericResponse = {
      success: true as const,
      message: OTP_GENERIC_RESEND_MESSAGE,
    };

    if (!user || user.emailVerifiedAt) {
      this.rateLimitService.recordResendCooldown(email);
      return genericResponse;
    }

    const latestOtp = await this.emailOtpService.getLatestOtp(user.id);

    if (
      latestOtp &&
      Date.now() - latestOtp.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      throw new HttpException(
        'Tunggu 60 detik sebelum meminta kode verifikasi baru.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const requestsLastHour = await this.emailOtpService.countOtpRequestsSince(
      user.id,
      new Date(Date.now() - 60 * 60 * 1000),
    );

    if (requestsLastHour >= OTP_MAX_REQUESTS_PER_HOUR) {
      throw new HttpException(
        'Terlalu banyak permintaan kode verifikasi. Silakan coba lagi nanti.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    let issuedOtp: { id: string; otp: string } | null = null;

    try {
      this.rateLimitService.recordResendCooldown(email);
      issuedOtp = await this.emailOtpService.issueOtp(user.id, email);
      await this.mailService.sendOtpEmail(email, issuedOtp.otp);
    } catch (error: unknown) {
      if (issuedOtp) {
        await this.emailOtpService
          .discardOtp(issuedOtp.id)
          .catch(() => undefined);
      }

      if (error instanceof HttpException) throw error;

      throw new ServiceUnavailableException(
        'Gagal mengirim kode verifikasi. Silakan coba lagi.',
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

        const redirectUrl = resolved.user.hasCompletedBusinessProfile
          ? `${frontendUrl}/dashboard`
          : `${frontendUrl}/dashboard/profil-usaha${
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
            },
          },
        },
      });

      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      return {
        hasCompletedBusinessProfile: Boolean(user.hasCompletedBusinessProfile),
        profile: user.businessProfile,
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
        profile: user.businessProfile ?? null,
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

  async forgotPassword(rawEmail: string) {
    const email = rawEmail.trim().toLowerCase();
    const provider = await this.findPasswordResetProvider(email);

    if (!provider) return this.passwordResetResponse();

    this.deleteExistingResetTokens(email);
    const token = randomBytes(32).toString('hex');
    this.passwordResetTokens.set(token, {
      email,
      provider,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    return this.passwordResetResponse(token);
  }

  async resetPassword(token: string, password: string) {
    const resetRequest = this.passwordResetTokens.get(token);

    if (!resetRequest || resetRequest.expiresAt < Date.now()) {
      this.passwordResetTokens.delete(token);
      throw new BadRequestException(
        'Tautan reset tidak valid atau sudah kedaluwarsa',
      );
    }

    const passwordHash = await argon2.hash(password);

    if (resetRequest.provider === 'database') {
      await this.prisma.user.update({
        where: { email: resetRequest.email },
        data: { passwordHash },
      });
    } else {
      const updated = await this.localStore.updatePassword(
        resetRequest.email,
        passwordHash,
      );
      if (!updated) throw new BadRequestException('Akun tidak ditemukan');
    }

    this.passwordResetTokens.delete(token);
    return { success: true, message: 'Kata sandi berhasil diperbarui' };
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
    const namaUsaha = dto.namaUsaha?.trim() ?? '';
    const alamatUsaha = dto.alamatUsaha?.trim() ?? '';
    const kecamatanUsaha = dto.kecamatanUsaha?.trim() ?? '';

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

      return {
        namaUsaha,
        alamatUsaha,
        kecamatanUsaha,
        belumMemilikiLokasi: false,
      };
    }

    return {
      namaUsaha: namaUsaha || 'Usaha Kuliner Baru',
      alamatUsaha: alamatUsaha || 'Belum Memiliki Lokasi Usaha',
      kecamatanUsaha: kecamatanUsaha || 'Belum Ditentukan',
      belumMemilikiLokasi: true,
    };
  }

  private async findPasswordResetProvider(
    email: string,
  ): Promise<'database' | 'local' | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      return user ? 'database' : null;
    } catch (error: unknown) {
      if (!this.shouldUseLocalFallback(error)) throw error;
      const user = await this.localStore.findByEmail(email);
      return user ? 'local' : null;
    }
  }

  private passwordResetResponse(resetToken?: string) {
    const response: {
      message: string;
      resetToken?: string;
      development?: boolean;
    } = {
      message:
        'Jika email terdaftar, instruksi reset kata sandi telah disiapkan.',
    };

    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.RESET_PASSWORD_DELIVERY === 'development'
    ) {
      response.development = true;
      if (resetToken) response.resetToken = resetToken;
    }

    return response;
  }

  private deleteExistingResetTokens(email: string) {
    for (const [token, request] of this.passwordResetTokens.entries()) {
      if (request.email === email || request.expiresAt < Date.now()) {
        this.passwordResetTokens.delete(token);
      }
    }
  }

  private toPublicUser(user: PublicUserInput) {
    const profile = user.businessProfile
      ? {
          namaUsaha: user.businessProfile.namaUsaha,
          alamatUsaha: user.businessProfile.alamatUsaha,
          kecamatanUsaha: user.businessProfile.kecamatanUsaha,
          belumMemilikiLokasi: user.businessProfile.belumMemilikiLokasi,
        }
      : null;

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
