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
import { LocalAuthStore, type LocalUserRecord } from './local-auth.store.js';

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
        const user = await this.localStore.create({ fullName, email, passwordHash });
        return this.createSessionResult(user);
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    let user: LocalUserRecord | Awaited<ReturnType<typeof this.prisma.user.findUnique>>;

    try {
      user = await this.prisma.user.findUnique({ where: { email } });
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

    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    return this.createSessionResult(user);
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
      throw new BadRequestException('Tautan reset tidak valid atau sudah kedaluwarsa');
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
    const response: { message: string; resetToken?: string; development?: boolean } = {
      message: 'Jika email terdaftar, instruksi reset kata sandi telah disiapkan.',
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

  private async createSessionResult(user: {
    id: string;
    fullName: string;
    email: string;
    plan: string;
    createdAt?: Date | string;
  }) {
    const accessToken = await this.jwtService.signAsync({ sub: user.id, email: user.email });

    return {
      accessToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        plan: user.plan,
        ...(user.createdAt ? { createdAt: user.createdAt } : {}),
      },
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

    return /(tenant\/user|ENOTFOUND|ECONNREFUSED|EACCES|database|connect|timeout|closed|terminated)/i.test(message);
  }

  private getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'code' in error) {
      return String(error.code);
    }
    return undefined;
  }
}
