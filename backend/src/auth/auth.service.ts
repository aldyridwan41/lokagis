import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as argon2 from 'argon2';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UpdateBusinessProfileDto } from './dto/business-profile.dto.js';
import {
  LocalAuthStore,
  type LocalBusinessProfileRecord,
} from './local-auth.store.js';

type PublicUserInput = {
  id: string;
  fullName: string;
  email: string;
  plan: string;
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
  passwordHash: string;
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
  ) {}

  async register(dto: RegisterDto) {
    const fullName = dto.fullName.trim();
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(dto.password);

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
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
        include: {
          businessProfile: true,
        },
      });

      return this.createSessionResult(user);
    } catch (error: unknown) {
      if (this.getErrorCode(error) === 'P2002') {
        throw new ConflictException('Email sudah terdaftar');
      }

      if (error instanceof ConflictException) throw error;

      if (this.shouldUseLocalFallback(error)) {
        this.logger.warn(
          'Database auth tidak tersedia. Menggunakan penyimpanan akun lokal development.',
        );
        const user = await this.localStore.create({
          fullName,
          email,
          passwordHash,
        });
        return this.createSessionResult(user);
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

    if (!user) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    return this.createSessionResult(user);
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
      return String(error.code);
    }
    return undefined;
  }
}
