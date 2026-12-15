import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

@Injectable()
export class EmailOtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async issueOtp(userId: string, email: string) {
    const otp = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codeHash = this.hashOtp(userId, otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

    const record = await this.prisma.$transaction(async (tx) => {
      await tx.emailOtp.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      return tx.emailOtp.create({
        data: {
          userId,
          email,
          codeHash,
          expiresAt,
        },
        select: { id: true, expiresAt: true },
      });
    });

    return {
      id: record.id,
      otp,
      expiresAt: record.expiresAt,
    };
  }

  async discardOtp(otpId: string): Promise<void> {
    await this.prisma.emailOtp.deleteMany({
      where: { id: otpId, consumedAt: null },
    });
  }

  async getLatestOtp(userId: string) {
    return this.prisma.emailOtp.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countOtpRequestsSince(userId: string, since: Date): Promise<number> {
    return this.prisma.emailOtp.count({
      where: { userId, createdAt: { gte: since } },
    });
  }

  async verifyOtp(userId: string, otp: string) {
    const latest = await this.getLatestOtp(userId);

    if (!latest) {
      throw new BadRequestException(
        'Kode verifikasi tidak valid atau sudah kedaluwarsa.',
      );
    }

    if (latest.consumedAt) {
      throw new BadRequestException(
        'Kode verifikasi sudah tidak berlaku. Silakan kirim ulang kode.',
      );
    }

    if (latest.attempts >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestException(
        'Terlalu banyak percobaan. Silakan kirim ulang kode verifikasi.',
      );
    }

    if (latest.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException(
        'Kode verifikasi sudah kedaluwarsa. Silakan kirim ulang kode.',
      );
    }

    if (!this.isOtpMatch(userId, otp, latest.codeHash)) {
      const nextAttempts = latest.attempts + 1;
      await this.prisma.emailOtp.updateMany({
        where: { id: latest.id, consumedAt: null },
        data: { attempts: { increment: 1 } },
      });

      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        throw new BadRequestException(
          'Terlalu banyak percobaan. Silakan kirim ulang kode verifikasi.',
        );
      }

      throw new BadRequestException('Kode verifikasi tidak valid.');
    }

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const consumed = await tx.emailOtp.updateMany({
        where: {
          id: latest.id,
          consumedAt: null,
          attempts: { lt: MAX_OTP_ATTEMPTS },
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Kode verifikasi sudah digunakan atau tidak berlaku.',
        );
      }

      return tx.user.update({
        where: { id: userId },
        data: { emailVerifiedAt: now },
        include: { businessProfile: true },
      });
    });
  }

  private hashOtp(userId: string, otp: string): string {
    return createHmac('sha256', this.getSecret())
      .update(`${userId}:${otp}`)
      .digest('hex');
  }

  private isOtpMatch(userId: string, otp: string, storedHash: string): boolean {
    const expected = Buffer.from(storedHash, 'hex');
    const actual = Buffer.from(this.hashOtp(userId, otp), 'hex');

    if (expected.length !== actual.length) {
      return false;
    }

    return timingSafeEqual(expected, actual);
  }

  private getSecret(): string {
    const secret =
      this.configService.get<string>('OTP_HMAC_SECRET') ||
      this.configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error('OTP_HMAC_SECRET atau JWT_SECRET wajib dikonfigurasi');
    }

    return secret;
  }
}
